"""One-time, read-only import of legacy identities into an independent SSO DB."""
import argparse
import json
import os
import re
import sqlite3
from collections import Counter
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

from sqlalchemy import MetaData, Table, create_engine, inspect, select
from sqlalchemy.exc import SQLAlchemyError


ACCOUNT_COLUMNS = (
    "account_id", "email", "display_name", "handle", "password_hash",
    "is_service_master", "created_at",
)
PASSKEY_COLUMNS = (
    "credential_id", "account_id", "public_key", "sign_count", "name", "transports",
    "backed_up", "created_at", "last_used_at",
)
HANDLE = re.compile(r"[A-Za-z][A-Za-z0-9_]{2,23}")


class MigrationConflict(Exception):
    pass


@contextmanager
def source_connection(url):
    engine = create_engine(url)
    try:
        with engine.connect() as connection:
            if connection.dialect.name == "sqlite":
                connection.exec_driver_sql("PRAGMA query_only = ON")
                connection.exec_driver_sql("BEGIN")
            elif connection.dialect.name == "postgresql":
                connection.exec_driver_sql("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
            else:
                raise MigrationConflict("읽기 전용 원본으로 PostgreSQL과 SQLite를 지원합니다.")
            yield connection
    finally:
        engine.dispose()


def read_table(connection, name, *, required=False):
    if not inspect(connection).has_table(name):
        if required:
            raise MigrationConflict(f"원본 DB에 {name} 테이블이 없습니다.")
        return []
    table = Table(name, MetaData(), autoload_with=connection)
    return [dict(row) for row in connection.execute(select(table)).mappings()]


def normalize_email(value):
    return str(value).strip().lower()


def epoch(value):
    if isinstance(value, int):
        return value
    date = value if isinstance(value, datetime) else datetime.fromisoformat(value)
    return int((date if date.tzinfo else date.replace(tzinfo=timezone.utc)).timestamp())


def read_legacy(contest_url, editor_url=None):
    with source_connection(contest_url) as db:
        identities = read_table(db, "identity_accounts", required=True)
        handles = read_table(db, "problems_identities")
        passwords = read_table(db, "account_passwords")
        staff = read_table(db, "staff_accounts")
        passkeys = read_table(db, "account_passkeys")
    editors = []
    if editor_url:
        with source_connection(editor_url) as db:
            editors = read_table(db, "users", required=True)
    return identities, handles, passwords, staff, passkeys, editors


def plan_import(identities, handles, passwords, staff, passkeys, editors):
    account_handles = {row["account_id"]: row["handle"].lower() for row in handles}
    password_by_email = {normalize_email(row["email"]): row["password_hash"] for row in passwords}
    masters = {normalize_email(row["email"]): row for row in staff if row.get("is_service_master")}
    accounts = {}
    ids = set()
    assigned = {}
    stats = Counter()

    for row in identities:
        email = normalize_email(row["email"])
        account_id = row["account_id"]
        handle = account_handles.get(account_id)
        if not email or account_id in ids or email in accounts:
            raise MigrationConflict("기존 ZOJ 계정에 중복된 이메일 또는 계정 ID가 있습니다.")
        if handle and (not HANDLE.fullmatch(handle) or handle in assigned):
            raise MigrationConflict("기존 Problems 아이디에 중복 또는 잘못된 값이 있습니다.")
        accounts[email] = dict(
            account_id=account_id, email=email, display_name=row["display_name"], handle=handle,
            password_hash=password_by_email.get(email), is_service_master=int(email in masters),
            created_at=epoch(row["created_at"]),
        )
        ids.add(account_id)
        if handle:
            assigned[handle] = email
        stats["contest_accounts"] += 1

    # All existing canonical Problems IDs win. If two systems provide a
    # conflicting optional Editor handle, keep it unset on the other account.
    seen_editor_emails = set()
    for row in sorted(editors, key=lambda value: normalize_email(value["email"])):
        email = normalize_email(row["email"])
        if email in seen_editor_emails:
            raise MigrationConflict("Editor에 같은 이메일을 쓰는 여러 계정이 있습니다.")
        seen_editor_emails.add(email)
        linked_id = row.get("central_account_id")
        account = accounts.get(email)
        if account and linked_id and linked_id != account["account_id"]:
            raise MigrationConflict("Editor의 공통 계정 연결과 Contest 계정 ID가 일치하지 않습니다.")
        if account is None:
            account_id = linked_id or str(uuid5(NAMESPACE_URL, "zoj-editor:legacy:" + email))
            if not email or account_id in ids:
                raise MigrationConflict("Editor 계정의 이메일 또는 공통 계정 연결이 중복됩니다.")
            account = dict(
                account_id=account_id, email=email, display_name=row["display_name"], handle=None,
                password_hash=password_by_email.get(email), is_service_master=int(email in masters),
                created_at=epoch(row["created_at"]),
            )
            accounts[email] = account
            ids.add(account_id)
            stats["editor_only_accounts"] += 1
        if account["handle"]:
            continue
        handle = str(row.get("handle") or "").strip().lower()
        if not HANDLE.fullmatch(handle) or handle in assigned:
            stats["editor_handles_pending"] += 1
            continue
        account["handle"] = handle
        assigned[handle] = email

    # A provisioned service master can exist before their first verified login.
    for email, row in sorted(masters.items()):
        if email in accounts:
            continue
        account_id = str(uuid5(NAMESPACE_URL, "zoj-staff:legacy:" + email))
        if not email or account_id in ids:
            raise MigrationConflict("서비스 관리자 이메일 또는 계정 ID가 올바르지 않습니다.")
        accounts[email] = dict(
            account_id=account_id, email=email, display_name=row.get("display_name") or email,
            handle=None, password_hash=password_by_email.get(email), is_service_master=1,
            created_at=epoch(row["created_at"]) if row.get("created_at") else 0,
        )
        ids.add(account_id)
        stats["provisioned_service_masters"] += 1

    imported_passkeys = []
    for value in passkeys:
        if value["account_id"] not in ids:
            raise MigrationConflict("등록된 계정이 없는 패스키가 있습니다.")
        row = {key: value[key] for key in PASSKEY_COLUMNS}
        transports = row["transports"]
        if isinstance(transports, str):
            transports = json.loads(transports)
        if not isinstance(transports, list):
            raise MigrationConflict("기존 패스키의 전송 정보 형식이 잘못되었습니다.")
        row.update(transports=json.dumps(transports, separators=(",", ":")), backed_up=int(bool(row["backed_up"])))
        imported_passkeys.append(row)

    stats["accounts"] = len(accounts)
    stats["handles"] = sum(account["handle"] is not None for account in accounts.values())
    stats["passwords"] = sum(account["password_hash"] is not None for account in accounts.values())
    stats["service_masters"] = sum(account["is_service_master"] for account in accounts.values())
    stats["passkeys"] = len(imported_passkeys)
    stats["unmatched_passwords"] = len(set(password_by_email) - set(accounts))
    return list(accounts.values()), imported_passkeys, dict(stats)


def load_rows(db, table, columns, rows, *, write):
    if not rows:
        return 0
    key_column = columns[0]
    selection = f"SELECT {', '.join(columns)} FROM {table}"
    fields = ", ".join(columns)
    placeholders = ", ".join("?" for _ in columns)
    pending = 0
    for row in rows:
        values = tuple(row[col] for col in columns)
        current = db.execute(selection + f" WHERE {key_column} = ?", (row[key_column],)).fetchone()
        if current == values:
            continue
        if current:
            raise MigrationConflict(f"대상 SSO DB의 {table} 레코드가 원본과 다릅니다. 기존 값을 덮어쓰지 않습니다.")
        if table == "accounts":
            duplicate = db.execute(
                "SELECT 1 FROM accounts WHERE email = ? COLLATE NOCASE OR handle = ? COLLATE NOCASE",
                (row["email"], row["handle"]),
            ).fetchone()
            if duplicate:
                raise MigrationConflict("대상 SSO DB에 같은 이메일 또는 아이디의 다른 계정이 있습니다.")
        if write:
            db.execute(f"INSERT INTO {table} ({fields}) VALUES ({placeholders})", values)
        pending += 1
    return pending


def transfer(destination, accounts, passkeys, *, write=False):
    if write:
        from zoj_sso.store import initialize

        initialize(destination)
    elif not destination.exists():
        return len(accounts), len(passkeys)
    spec = destination.resolve().as_uri() + ("?mode=rw" if write else "?mode=ro")
    db = sqlite3.connect(spec, uri=True, timeout=10)
    try:
        db.execute("PRAGMA foreign_keys = ON")
        with db:
            db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            return (
                load_rows(db, "accounts", ACCOUNT_COLUMNS, accounts, write=write),
                load_rows(db, "passkeys", PASSKEY_COLUMNS, passkeys, write=write),
            )
    finally:
        db.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--destination", type=Path, required=True)
    parser.add_argument("--apply", action="store_true", help="확인한 계획을 독립 SSO DB에 기록합니다.")
    args = parser.parse_args()
    os.umask(0o077)
    source = os.environ.get("ZOJ_LEGACY_DATABASE_URL")
    if not source:
        parser.error("ZOJ_LEGACY_DATABASE_URL을 지정해 주세요.")
    try:
        accounts, passkeys, stats = plan_import(*read_legacy(source, os.environ.get("EDITOR_LEGACY_DATABASE_URL")))
        added, credentials = transfer(args.destination, accounts, passkeys, write=args.apply)
    except MigrationConflict as error:
        parser.exit(1, str(error) + "\n")
    except (SQLAlchemyError, sqlite3.Error, ValueError, TypeError, KeyError):
        parser.exit(1, "원본 DB의 연결과 대상 SSO 스키마 또는 계정 데이터 형식을 확인해 주세요.\n")
    print(json.dumps({
        "mode": "applied" if args.apply else "preview",
        "new_accounts": added, "new_passkeys": credentials, **stats,
    }, ensure_ascii=False, sort_keys=True))


if __name__ == "__main__":
    main()

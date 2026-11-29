import sqlite3
from uuid import uuid4

import pytest

from tools.migrate_legacy import MigrationConflict, plan_import, read_legacy, transfer


def legacy_fixture(tmp_path):
    account_id = str(uuid4())
    contest = tmp_path / "legacy-contest.db"
    editor = tmp_path / "legacy-editor.db"
    with sqlite3.connect(contest) as db:
        db.executescript("""
        CREATE TABLE identity_accounts(account_id TEXT, email TEXT, display_name TEXT, created_at TEXT);
        CREATE TABLE problems_identities(account_id TEXT, handle TEXT);
        CREATE TABLE account_passwords(email TEXT, password_hash TEXT);
        CREATE TABLE staff_accounts(email TEXT, is_service_master BOOLEAN);
        CREATE TABLE account_passkeys(
            credential_id TEXT, account_id TEXT, public_key TEXT, sign_count INTEGER,
            name TEXT, transports JSON, backed_up BOOLEAN, created_at INTEGER, last_used_at INTEGER
        );
        """)
        db.execute("INSERT INTO identity_accounts VALUES (?,?,?,?)", (account_id, "old@example.com", "이전 계정", "2026-06-01T09:00:00+09:00"))
        db.execute("INSERT INTO problems_identities VALUES (?,?)", (account_id, "Legacy_Id"))
        db.execute("INSERT INTO account_passwords VALUES (?,?)", ("old@example.com", "legacy-password-hash-fixture"))
        db.execute("INSERT INTO staff_accounts VALUES (?,1)", ("old@example.com",))
        db.execute("INSERT INTO account_passkeys VALUES (?,?,?,7,?,?,1,123,456)", ("credential", account_id, "public-key", "기기", '["usb"]'))
    with sqlite3.connect(editor) as db:
        db.execute("CREATE TABLE users(email TEXT, handle TEXT, central_account_id TEXT, display_name TEXT, created_at INTEGER)")
        db.executemany("INSERT INTO users VALUES (?,?,?,?,?)", [
            ("old@example.com", "another_local_id", account_id, "Editor 표시", 345),
            ("only@example.com", "new_editor", None, "Editor 사용자", 678),
            ("collision@example.com", "LEGACY_ID", None, "아이디 충돌", 789),
        ])
    return account_id, f"sqlite:///{contest}", f"sqlite:///{editor}"


def test_preserves_existing_ids_and_protects_links(tmp_path):
    account_id, contest, editor = legacy_fixture(tmp_path)
    accounts, passkeys, summary = plan_import(*read_legacy(contest, editor))
    by_email = {account["email"]: account for account in accounts}
    assert sum(account["is_service_master"] for account in accounts) == 1
    assert by_email["old@example.com"]["account_id"] == account_id
    assert by_email["old@example.com"]["handle"] == "legacy_id"
    assert by_email["old@example.com"]["password_hash"] == "legacy-password-hash-fixture"
    assert by_email["only@example.com"]["handle"] == "new_editor"
    assert by_email["collision@example.com"]["handle"] is None
    assert summary["editor_handles_pending"] == 1
    assert summary["service_masters"] == 1
    assert passkeys[0]["sign_count"] == 7 and passkeys[0]["account_id"] == account_id
    target = tmp_path / "new" / "sso.sqlite3"
    assert transfer(target, accounts, passkeys) == (3, 1)
    assert not target.exists()
    assert transfer(target, accounts, passkeys, write=True) == (3, 1)
    assert transfer(target, accounts, passkeys, write=True) == (0, 0)
    with sqlite3.connect(target) as db:
        assert db.execute("SELECT count(*) FROM sessions").fetchone()[0] == 0
        db.execute("UPDATE accounts SET display_name='새 표시 이름' WHERE account_id=?", (account_id,))
    new = {**accounts[0], "account_id": str(uuid4()), "email": "new@example.com", "handle": "new_user"}
    with pytest.raises(MigrationConflict):
        transfer(target, [new, *accounts], passkeys, write=True)
    with sqlite3.connect(target) as db:
        assert db.execute("SELECT count(*) FROM accounts").fetchone()[0] == 3
        assert db.execute("SELECT display_name FROM accounts WHERE account_id=?", (account_id,)).fetchone()[0] == "새 표시 이름"


def test_rejects_cross_account_editor_binding(tmp_path):
    _, contest, editor = legacy_fixture(tmp_path)
    tables = read_legacy(contest, editor)
    next(row for row in tables[-1] if row["email"] == "old@example.com")["central_account_id"] = str(uuid4())
    with pytest.raises(MigrationConflict):
        plan_import(*tables)

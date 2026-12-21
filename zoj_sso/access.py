"""Operator-visible authentication and platform visits. Never store proofs or URLs."""

import logging
import sqlite3
import time
from datetime import datetime, timezone

from . import login_security
from .credentials import normalize_identifier
from .store import connect, digest

LOG = logging.getLogger(__name__)
VISIT_INTERVAL = 600
AUTH_EVENTS = {
    "/api/auth/login-options": "login_start",
    "/api/auth/otp/request": "otp_request",
    "/api/auth/otp/verify": "otp_login",
    "/api/auth/password": "password_login",
    "/api/auth/passkey/options": "passkey_request",
    "/api/auth/passkey/verify": "passkey_login",
    "/api/auth/session/replace": "session_replace",
}


def identify(request, platform=None, *, account=None, identifier=None, account_id=None):
    info = {"platform": platform or "sso", "account_id": account["account_id"] if account else account_id}
    if identifier:
        try:
            info["identifier"] = normalize_identifier(identifier)[1]
        except ValueError:
            pass
    request.state.access = info


def visit(db, request, account, platform, *, browser=False):
    # Only record a session check once per service per interval. In particular
    # the dashboard's auto-refresh must not take a SQLite write lock every time.
    key = digest(account["session_id"])
    now = int(time.time())
    if db.execute(
        "SELECT 1 FROM access_events WHERE session_key=? AND platform=? AND occurred_at>?",
        (key, platform, now - VISIT_INTERVAL),
    ).fetchone():
        return
    request.state.visit = dict(platform=platform, account_id=account["account_id"], session_key=key,
                               browser=browser, environment=account["environment"])


def record(path, event, status, info, reason, address, user_agent):
    now = int(time.time())
    session_key = info.get("session_key")
    platform = info.get("platform", "sso")
    if status >= 400:
        outcome = {"session_conflict": "conflict", "additional_verification_required": "verification"}.get(
            reason, "failed",
        )
    elif event in {"login_start", "otp_request", "passkey_request"}:
        outcome = "attempt"
    elif session_key:
        outcome = "access"
    else:
        outcome = "success"
    environment = info.get("environment")
    if info.get("browser", True):
        environment = login_security.environment_label(user_agent) if user_agent else environment
    else:
        address = None
    try:
        with connect(path, write=True) as db:
            account_id = info.get("account_id")
            identifier = info.get("identifier")
            if not account_id and identifier:
                column = "email" if "@" in identifier else "handle"
                account = db.execute(f"SELECT account_id FROM accounts WHERE {column}=?", (identifier,)).fetchone()
                account_id = account[0] if account else None
            db.execute(
                """INSERT INTO access_events(occurred_at, platform, event_type, outcome, account_id, identifier,
                       client_ip, environment, status_code, reason, session_key)
                   SELECT ?,?,?,?,?,?,?,?,?,?,?
                   WHERE ? IS NULL OR NOT EXISTS (
                       SELECT 1 FROM access_events WHERE session_key=? AND platform=? AND occurred_at>?
                   )""",
                (now, platform, event, outcome, account_id, identifier, address, environment, status, reason,
                 session_key, session_key, session_key, platform, now - VISIT_INTERVAL),
            )
    except sqlite3.Error:
        LOG.exception("Could not save platform access event")


def directory(db, payload, now, master_email):
    args = {"master": master_email, "limit": payload.limit, "since": now - 86400}
    where = []
    for column in ("platform", "outcome"):
        if value := getattr(payload, column):
            where.append(f"e.{column}=:{column}")
            args[column] = value
    if payload.search.strip():
        where.append("""(instr(lower(a.email),:q)>0 OR instr(lower(a.handle),:q)>0
                      OR instr(lower(e.identifier),:q)>0 OR instr(e.client_ip,:q)>0)""")
        args["q"] = payload.search.strip().lower()
    operator = """(a.is_service_master=1 AND a.email=:master OR EXISTS (
                  SELECT 1 FROM service_operator_grants g WHERE g.account_id=a.account_id))"""
    if payload.operators_only:
        where.append(operator)
    source = " FROM access_events e LEFT JOIN accounts a ON a.account_id=e.account_id WHERE "
    source += " AND ".join(where) or "1"
    stats = dict(db.execute(
        """SELECT COUNT(*) AS total_count, COUNT(DISTINCT e.account_id) AS unique_account_count,
        COUNT(*) FILTER (WHERE e.outcome='success') AS success_count,
        COUNT(*) FILTER (WHERE e.outcome='failed') AS failed_count,
        COUNT(*) FILTER (WHERE e.outcome='attempt') AS attempt_count,
        COUNT(*) FILTER (WHERE e.outcome='access') AS access_count""" + source + " AND e.occurred_at>:since", args,
    ).fetchone())
    if payload.before:
        source += " AND e.event_id<:before"
        args["before"] = payload.before
    rows = db.execute(
        f"""SELECT e.event_id AS access_log_id, e.occurred_at, e.platform, e.event_type, e.outcome,
               e.identifier, e.client_ip, e.environment AS user_agent, e.status_code, e.reason,
               a.email, a.handle, a.display_name,
               CASE WHEN {operator} THEN 'admin' ELSE 'general' END AS account_scope"""
        + source + " ORDER BY e.event_id DESC LIMIT :limit+1", args,
    ).fetchall()
    items = []
    for row in rows[:payload.limit]:
        item = dict(row)
        item["created_at"] = datetime.fromtimestamp(item.pop("occurred_at"), timezone.utc).isoformat()
        items.append(item)
    return {"items": items, "stats": stats,
            "next_cursor": str(items[-1]["access_log_id"]) if len(rows) > payload.limit else None}

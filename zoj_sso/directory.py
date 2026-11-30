"""Read the allowlisted identity data served to authenticated Core administrators."""

import sqlite3
from typing import Literal

from .store import ACCOUNT_ACTIVITY_RETENTION_SECONDS

CredentialFilter = Literal["all", "set", "unset"]
PASSWORD_CONFIGURED = "(a.password_hash IS NOT NULL AND a.password_hash <> '')"
PASSKEY_CONFIGURED = "EXISTS (SELECT 1 FROM passkeys WHERE account_id = a.account_id)"
HISTORY_LIMIT = 30

ACCOUNT_SUMMARIES = f"""
SELECT a.account_id, a.email, a.display_name, a.handle, a.created_at, a.is_service_master,
       {PASSWORD_CONFIGURED} AS password_configured,
       (SELECT COUNT(*) FROM passkeys WHERE account_id = a.account_id) AS passkey_count,
       (SELECT MAX(last_used_at) FROM passkeys WHERE account_id = a.account_id) AS passkey_used_at,
       (SELECT MAX(auth_at) FROM sessions WHERE account_id = a.account_id) AS session_auth_at,
       (SELECT MAX(occurred_at) FROM account_activity
        WHERE account_id = a.account_id AND occurred_at > :cutoff) AS event_at,
       (SELECT MAX(occurred_at) FROM account_activity
        WHERE account_id = a.account_id AND occurred_at > :cutoff
          AND action IN ('otp_login', 'password_login', 'passkey_login', 'password_changed')) AS auth_event_at
FROM accounts AS a
"""


def summary_data(row: sqlite3.Row) -> dict:
    auth_times = (row["passkey_used_at"], row["session_auth_at"], row["auth_event_at"])
    auth_at = max((at for at in auth_times if at is not None), default=None)
    activity_times = (auth_at, row["event_at"])
    return {
        **{key: row[key] for key in ("account_id", "email", "handle", "display_name", "created_at", "passkey_count")},
        "is_service_master": bool(row["is_service_master"]),
        "password_configured": bool(row["password_configured"]),
        "last_auth_at": auth_at,
        "last_activity_at": max((at for at in activity_times if at is not None), default=None),
    }


def list_accounts(
    db: sqlite3.Connection, *, now: int, search: str, limit: int, offset: int,
    password: CredentialFilter, passkey: CredentialFilter,
) -> dict:
    where = []
    params = {"cutoff": now - ACCOUNT_ACTIVITY_RETENTION_SECONDS, "limit": limit, "offset": offset}
    if search := search.strip():
        escaped = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        params["search"] = f"%{escaped}%"
        where.append(
            "(" + " OR ".join(
                f"{column} LIKE :search ESCAPE '\\'"
                for column in ("a.account_id", "a.email", "a.handle", "a.display_name")
            ) + ")",
        )
    if password != "all":
        where.append(f"{PASSWORD_CONFIGURED} = :password")
        params["password"] = password == "set"
    if passkey != "all":
        where.append(f"({PASSKEY_CONFIGURED}) = :passkey")
        params["passkey"] = passkey == "set"
    predicate = " WHERE " + " AND ".join(where) if where else ""
    total = db.execute("SELECT COUNT(*) FROM accounts AS a" + predicate, params).fetchone()[0]
    rows = db.execute(
        ACCOUNT_SUMMARIES + predicate + " ORDER BY a.created_at DESC, a.account_id LIMIT :limit OFFSET :offset",
        params,
    )
    return {"items": [summary_data(row) for row in rows], "total_count": total}


def account_detail(db: sqlite3.Connection, account_id: str, now: int) -> dict | None:
    cutoff = now - ACCOUNT_ACTIVITY_RETENTION_SECONDS
    row = db.execute(
        ACCOUNT_SUMMARIES + " WHERE a.account_id = :account_id",
        {"account_id": account_id, "cutoff": cutoff},
    ).fetchone()
    if row is None:
        return None
    sessions = db.execute(
        """
        SELECT s.created_at, s.auth_at, s.expires_at,
               (SELECT GROUP_CONCAT(link.client) FROM client_sessions AS link
                WHERE link.session_id = s.session_id) AS clients
        FROM sessions AS s
        WHERE s.account_id = ? AND s.expires_at > ?
        ORDER BY s.auth_at DESC, s.session_id
        LIMIT ?
        """,
        (account_id, now, HISTORY_LIMIT),
    )
    events = db.execute(
        "SELECT action, occurred_at, client FROM account_activity "
        "WHERE account_id = ? AND occurred_at > ? ORDER BY occurred_at DESC, activity_id DESC LIMIT ?",
        (account_id, cutoff, HISTORY_LIMIT),
    )
    return {
        **summary_data(row),
        "sessions": [
            {
                **{key: session[key] for key in ("created_at", "auth_at", "expires_at")},
                "clients": sorted(session["clients"].split(",")) if session["clients"] else [],
            }
            for session in sessions
        ],
        "events": [dict(event) for event in events],
    }

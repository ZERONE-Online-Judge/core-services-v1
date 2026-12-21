import hashlib
import os
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

ACCOUNT_ACTIVITY_RETENTION_SECONDS = 90 * 24 * 3600

SCHEMA = """
CREATE TABLE IF NOT EXISTS accounts (
    account_id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    handle TEXT UNIQUE COLLATE NOCASE,
    handle_changed_at INTEGER,
    avatar_emoji TEXT,
    avatar_version TEXT,
    membership_email TEXT,
    suspension_reason TEXT,
    suspended_at INTEGER,
    password_hash TEXT,
    is_service_master INTEGER NOT NULL DEFAULT 0 CHECK (is_service_master IN (0, 1)),
    created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    session_id TEXT PRIMARY KEY NOT NULL,
    account_id TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    auth_at INTEGER NOT NULL,
    environment TEXT
);
CREATE TABLE IF NOT EXISTS account_avatars (
    account_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    version TEXT NOT NULL,
    image BLOB NOT NULL CHECK (length(image) <= 102400),
    updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS sessions_account_auth ON sessions(account_id, auth_at DESC);
CREATE TABLE IF NOT EXISTS trusted_login_environments (
    account_id TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    device_hash TEXT NOT NULL,
    address_hash TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    PRIMARY KEY (account_id, device_hash, address_hash)
);
CREATE INDEX IF NOT EXISTS trusted_login_expiry ON trusted_login_environments(expires_at);
CREATE TABLE IF NOT EXISTS login_transfers (
    transfer_hash TEXT PRIMARY KEY NOT NULL,
    account_id TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    device_hash TEXT NOT NULL,
    address_hash TEXT,
    destination TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('otp_login', 'password_login', 'passkey_login')),
    session_snapshot TEXT NOT NULL,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_transfers_expiry ON login_transfers(expires_at);
CREATE INDEX IF NOT EXISTS login_transfers_account ON login_transfers(account_id);
CREATE TABLE IF NOT EXISTS signup_password_enrollments (
    session_id TEXT PRIMARY KEY NOT NULL REFERENCES sessions(session_id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS client_sessions (
    session_id TEXT NOT NULL REFERENCES sessions(session_id) ON DELETE CASCADE,
    client TEXT NOT NULL,
    PRIMARY KEY (session_id, client)
);
CREATE TABLE IF NOT EXISTS access_tokens (
    token_hash TEXT PRIMARY KEY NOT NULL,
    session_id TEXT NOT NULL REFERENCES sessions(session_id) ON DELETE CASCADE,
    client TEXT NOT NULL,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS access_tokens_expiry ON access_tokens(expires_at);
CREATE TABLE IF NOT EXISTS service_operator_grants (
    account_id TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    permission TEXT NOT NULL,
    PRIMARY KEY (account_id, permission)
);
CREATE TABLE IF NOT EXISTS account_email_aliases (
    email TEXT PRIMARY KEY NOT NULL COLLATE NOCASE,
    account_id TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS suspended_sessions (
    session_id TEXT PRIMARY KEY NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    account_id TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS suspended_sessions_expiry ON suspended_sessions(expires_at);
CREATE TABLE IF NOT EXISTS suspended_client_sessions (
    session_id TEXT NOT NULL REFERENCES suspended_sessions(session_id) ON DELETE CASCADE,
    client TEXT NOT NULL,
    PRIMARY KEY (session_id, client)
);
CREATE TABLE IF NOT EXISTS suspended_access_tokens (
    token_hash TEXT PRIMARY KEY NOT NULL,
    session_id TEXT NOT NULL REFERENCES suspended_sessions(session_id) ON DELETE CASCADE,
    client TEXT NOT NULL,
    expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_identity_audit (
    audit_id INTEGER PRIMARY KEY,
    actor_account_id TEXT NOT NULL,
    subject_account_id TEXT NOT NULL,
    action TEXT NOT NULL,
    occurred_at INTEGER NOT NULL,
    details TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS otp_challenges (
    challenge_hash TEXT PRIMARY KEY NOT NULL,
    email TEXT,
    code_hash TEXT NOT NULL,
    destination TEXT NOT NULL,
    purpose TEXT NOT NULL,
    session_id TEXT REFERENCES sessions(session_id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS otp_challenges_expiry ON otp_challenges(expires_at);
CREATE TABLE IF NOT EXISTS rates (
    key TEXT PRIMARY KEY NOT NULL,
    count INTEGER NOT NULL,
    window_until INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rates_expiry ON rates(window_until);
CREATE TABLE IF NOT EXISTS passkeys (
    credential_id TEXT PRIMARY KEY NOT NULL,
    account_id TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    public_key TEXT NOT NULL,
    sign_count INTEGER NOT NULL DEFAULT 0,
    name TEXT NOT NULL,
    transports TEXT NOT NULL DEFAULT '[]',
    backed_up INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    last_used_at INTEGER
);
CREATE INDEX IF NOT EXISTS passkeys_account ON passkeys(account_id);
CREATE TABLE IF NOT EXISTS account_activity (
    activity_id INTEGER PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    occurred_at INTEGER NOT NULL,
    action TEXT NOT NULL CHECK (action IN (
        'otp_login', 'password_login', 'passkey_login', 'service_linked', 'logout',
        'password_set', 'password_changed', 'passkey_added', 'passkey_removed'
    )),
    client TEXT CHECK (client IN ('home', 'contest', 'editor', 'problems', 'admin'))
);
CREATE INDEX IF NOT EXISTS account_activity_recent
ON account_activity(account_id, occurred_at DESC, activity_id DESC);
CREATE INDEX IF NOT EXISTS account_activity_expiry ON account_activity(occurred_at);
CREATE TABLE IF NOT EXISTS passkey_challenges (
    challenge_hash TEXT PRIMARY KEY NOT NULL,
    challenge TEXT NOT NULL,
    account_id TEXT,
    destination TEXT NOT NULL,
    purpose TEXT NOT NULL,
    session_id TEXT REFERENCES sessions(session_id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS passkey_challenges_expiry ON passkey_challenges(expires_at);
CREATE TABLE IF NOT EXISTS contact_inquiries (
    contact_inquiry_id TEXT PRIMARY KEY,
    service TEXT NOT NULL CHECK (service IN ('common', 'home', 'contest', 'editor', 'sso', 'problems', 'admin')),
    title TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    sender_email TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'answered')),
    created_at INTEGER NOT NULL,
    answer_body TEXT,
    answered_at INTEGER,
    answered_by_email TEXT
);
CREATE INDEX IF NOT EXISTS contact_inquiries_recent
ON contact_inquiries(created_at DESC, contact_inquiry_id DESC);
CREATE INDEX IF NOT EXISTS contact_inquiries_service_recent
ON contact_inquiries(service, created_at DESC, contact_inquiry_id DESC);
CREATE TABLE IF NOT EXISTS mail_deliveries (
    sender TEXT NOT NULL,
    delivery_id TEXT NOT NULL,
    payload_hash TEXT NOT NULL,
    recipient TEXT,
    dispatch_recipient TEXT,
    subject TEXT,
    body_text TEXT,
    body_html TEXT,
    priority INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('queued', 'sending', 'sent', 'failed', 'canceled')),
    attempts INTEGER NOT NULL DEFAULT 0,
    available_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    lease_token TEXT,
    lease_until INTEGER,
    finished_at INTEGER,
    PRIMARY KEY (sender, delivery_id)
);
CREATE INDEX IF NOT EXISTS mail_deliveries_queue
ON mail_deliveries(priority DESC, available_at, sender, delivery_id) WHERE status = 'queued';
CREATE INDEX IF NOT EXISTS mail_deliveries_leases
ON mail_deliveries(lease_until) WHERE status = 'sending';
CREATE INDEX IF NOT EXISTS mail_deliveries_expiry
ON mail_deliveries(expires_at) WHERE status IN ('queued', 'sending');
CREATE INDEX IF NOT EXISTS mail_deliveries_finished
ON mail_deliveries(finished_at) WHERE finished_at IS NOT NULL;
"""


@contextmanager
def connect(path: str | Path, *, write: bool = False) -> Iterator[sqlite3.Connection]:
    connection = sqlite3.connect(path, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        with connection:
            if write:
                connection.execute("BEGIN IMMEDIATE")
            yield connection
    finally:
        connection.close()


def initialize(path: str | Path) -> None:
    Path(path).parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    try:
        descriptor = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError:
        pass
    else:
        os.close(descriptor)
    with connect(path) as connection:
        connection.execute("PRAGMA journal_mode = WAL")
        connection.executescript(SCHEMA)
    with connect(path, write=True) as connection:
        if not connection.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='access_events'").fetchone():
            connection.execute("""
                CREATE TABLE access_events (
                    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    occurred_at INTEGER NOT NULL,
                    platform TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    outcome TEXT NOT NULL,
                    account_id TEXT REFERENCES accounts(account_id) ON DELETE CASCADE,
                    identifier TEXT,
                    client_ip TEXT,
                    environment TEXT,
                    status_code INTEGER,
                    reason TEXT,
                    session_key TEXT
                )""")
            connection.execute("CREATE INDEX access_time ON access_events(occurred_at)")
            connection.execute("CREATE INDEX access_session ON access_events(session_key,platform,occurred_at)")
            connection.execute("CREATE INDEX access_platform ON access_events(platform,event_id)")
            connection.execute("""
                INSERT INTO access_events(occurred_at, platform, event_type, outcome, account_id)
                SELECT occurred_at, COALESCE(client,'sso'), action,
                    CASE action WHEN 'service_linked' THEN 'access' WHEN 'logout' THEN 'logout' ELSE 'success' END,
                    account_id FROM account_activity
                WHERE action IN ('password_login','otp_login','passkey_login','service_linked','logout')
                ORDER BY occurred_at, activity_id""")
        columns = {column["name"] for column in connection.execute("PRAGMA table_info(accounts)")}
        if "avatar_emoji" not in columns:
            connection.execute("ALTER TABLE accounts ADD COLUMN avatar_emoji TEXT")
        if "avatar_version" not in columns:
            connection.execute("ALTER TABLE accounts ADD COLUMN avatar_version TEXT")
        if "handle_changed_at" not in columns:
            connection.execute("ALTER TABLE accounts ADD COLUMN handle_changed_at INTEGER")
        for column, data_type in (("membership_email", "TEXT"), ("suspension_reason", "TEXT"), ("suspended_at", "INTEGER")):
            if column not in columns:
                connection.execute(f"ALTER TABLE accounts ADD COLUMN {column} {data_type}")
        session_columns = {column["name"] for column in connection.execute("PRAGMA table_info(sessions)")}
        if "environment" not in session_columns:
            connection.execute("ALTER TABLE sessions ADD COLUMN environment TEXT")
        mail_columns = {column["name"] for column in connection.execute("PRAGMA table_info(mail_deliveries)")}
        if "dispatch_recipient" not in mail_columns:
            connection.execute("ALTER TABLE mail_deliveries ADD COLUMN dispatch_recipient TEXT")
        if "log_recipient" not in mail_columns:
            connection.execute("ALTER TABLE mail_deliveries ADD COLUMN log_recipient TEXT")
            connection.execute("ALTER TABLE mail_deliveries ADD COLUMN log_subject TEXT")
            connection.execute("ALTER TABLE mail_deliveries ADD COLUMN source_platform TEXT")
            connection.execute("""UPDATE mail_deliveries SET log_recipient=COALESCE(dispatch_recipient,recipient),
                               log_subject=CASE WHEN sender='sso' AND priority=100 THEN '이메일 인증' END""")


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def record_account_activity(
    db: sqlite3.Connection, account_id: str, action: str, now: int, client: str | None = None,
) -> None:
    if action == "logout":
        db.execute("""INSERT INTO access_events(occurred_at, platform, event_type, outcome, account_id)
                    VALUES (?,?,'logout','logout',?)""", (now, client or "sso", account_id))
    db.execute(
        "INSERT INTO account_activity(account_id, occurred_at, action, client) VALUES (?, ?, ?, ?)",
        (account_id, now, action, client),
    )


def prune_account_activity(db: sqlite3.Connection, now: int) -> None:
    db.execute("DELETE FROM access_events WHERE occurred_at <= ?", (now - ACCOUNT_ACTIVITY_RETENTION_SECONDS,))
    db.execute("DELETE FROM account_activity WHERE occurred_at <= ?", (now - ACCOUNT_ACTIVITY_RETENTION_SECONDS,))


def clean_expired(db: sqlite3.Connection, now: int) -> None:
    db.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
    db.execute("DELETE FROM suspended_sessions WHERE expires_at <= ?", (now,))
    db.execute("DELETE FROM signup_password_enrollments WHERE expires_at <= ?", (now,))
    db.execute("DELETE FROM access_tokens WHERE expires_at <= ?", (now,))
    db.execute("DELETE FROM otp_challenges WHERE expires_at <= ?", (now,))
    db.execute("DELETE FROM passkey_challenges WHERE expires_at <= ?", (now,))
    db.execute("DELETE FROM login_transfers WHERE expires_at <= ?", (now,))
    db.execute("DELETE FROM trusted_login_environments WHERE expires_at <= ?", (now,))
    db.execute("DELETE FROM rates WHERE window_until <= ?", (now,))
    prune_account_activity(db, now)


SESSION_SELECT = """
SELECT accounts.*, sessions.session_id, sessions.expires_at, sessions.auth_at, sessions.environment
FROM sessions JOIN accounts USING(account_id)
"""


def session_for_token(db: sqlite3.Connection, token: str, now: int):
    return db.execute(
        SESSION_SELECT + " WHERE sessions.token_hash = ? AND sessions.expires_at > ?",
        (digest(token), now),
    ).fetchone()


def is_canonical_master(row: sqlite3.Row, master_email: str) -> bool:
    return bool(row["is_service_master"] and row["email"].lower() == master_email)


def account_data(row: sqlite3.Row, master_email: str, *, session: bool = False,
                 avatar_origin: str = "https://sso.zoj.kr") -> dict:
    from .avatars import avatar_url

    result = {
        "account_id": row["account_id"],
        "email": row["email"],
        "display_name": row["display_name"],
        "handle": row["handle"],
        "handle_changed_at": row["handle_changed_at"],
        "avatar_emoji": row["avatar_emoji"],
        "avatar_url": avatar_url(row, avatar_origin),
        "is_service_master": is_canonical_master(row, master_email),
    }
    if session:
        result.update(session_id=row["session_id"], expires_at=row["expires_at"])
    return result

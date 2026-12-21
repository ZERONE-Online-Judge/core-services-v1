"""Persistent mail outbox shared by the SSO API and delivery worker."""

import json
import re
import sqlite3
import time
from dataclasses import dataclass
from typing import Literal
from uuid import uuid4

from .settings import Settings
from .store import digest

DeliveryStatus = Literal["queued", "sending", "sent", "failed", "canceled"]
DeliverySender = Literal["sso", "contest", "editor", "problems"]
DELIVERY_STATUSES = ("queued", "sending", "sent", "failed", "canceled")


class MailConflict(Exception):
    """A sender already used the delivery ID for a different message."""


@dataclass(frozen=True)
class MailJob:
    sender: str
    delivery_id: str
    recipient: str
    subject: str
    body_text: str
    body_html: str | None
    attempts: int
    expires_at: int
    lease_token: str


def configured(settings: Settings) -> bool:
    if settings.mail_provider == "smtp":
        return bool(settings.smtp_host and settings.smtp_from_email)
    if settings.mail_provider == "resend":
        return bool(settings.resend_api_key and (settings.resend_from_email or settings.smtp_from_email))
    return False


def _receipt(row: sqlite3.Row | None) -> dict | None:
    if row is None:
        return None
    return {
        "delivery_id": row["delivery_id"],
        "status": row["status"],
        "sent_at": row["finished_at"] if row["status"] == "sent" else None,
    }


def lookup(db: sqlite3.Connection, sender: str, delivery_id: str) -> dict | None:
    return _receipt(db.execute(
        "SELECT delivery_id, status, finished_at FROM mail_deliveries WHERE sender = ? AND delivery_id = ?",
        (sender, delivery_id),
    ).fetchone())


def history_subject(subject: str) -> str:
    # Subject is the only message field kept on a receipt. Never retain codes
    # or deep links, including those supplied by older service templates.
    if re.search(r"https?://|www\.|(?:token|code|secret|key)=|[0-9]{6}|[A-Za-z0-9_-]{32,}", subject, re.I):
        return "인증 안내" if re.search(r"인증|로그인|otp|verify|code", subject, re.I) else "서비스 알림"
    return subject[:255]


def enqueue(
    db: sqlite3.Connection, *, sender: str, delivery_id: str, recipient: str, subject: str,
    body_text: str, body_html: str | None = None, expires_at: int | None = None, priority: int = 0,
    source_platform: str | None = None,
) -> dict:
    """Record a message inside the caller's write transaction."""
    payload_hash = digest(json.dumps(
        [recipient, subject, body_text, body_html, expires_at, priority], separators=(",", ":"), ensure_ascii=False,
    ))
    now = int(time.time())
    # Resend retains a provider idempotency key for 24 hours. Leave one hour
    # for transport and clock tolerance so stale jobs cannot outlive that key.
    if sender == "contest" and subject.startswith("[ZOJ Editor]"):
        source_platform = "editor"
    expiry = min(expires_at, now + 23 * 3600) if expires_at is not None else now + 23 * 3600
    db.execute(
        """INSERT INTO mail_deliveries(
            sender, delivery_id, payload_hash, recipient, subject, body_text, body_html,
            priority, status, available_at, expires_at, source_platform, log_recipient, log_subject
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?, ?, ?)
        ON CONFLICT(sender, delivery_id) DO NOTHING""",
        (sender, delivery_id, payload_hash, recipient, subject, body_text, body_html, priority, now, expiry,
         source_platform or sender, recipient, history_subject(subject)),
    )
    row = db.execute(
        """SELECT delivery_id, payload_hash, status, finished_at FROM mail_deliveries
        WHERE sender = ? AND delivery_id = ?""",
        (sender, delivery_id),
    ).fetchone()
    if row["payload_hash"] != payload_hash:
        raise MailConflict()
    return _receipt(row)


_FINISH = """UPDATE mail_deliveries SET status = :status, finished_at = :now,
    recipient = NULL, dispatch_recipient = NULL, subject = NULL, body_text = NULL, body_html = NULL,
    lease_token = NULL, lease_until = NULL"""


def cancel(db: sqlite3.Connection, sender: str, delivery_id: str) -> dict | None:
    db.execute(
        _FINISH + " WHERE sender = :sender AND delivery_id = :delivery_id AND status = 'queued'",
        {"status": "canceled", "now": int(time.time()), "sender": sender, "delivery_id": delivery_id},
    )
    return lookup(db, sender, delivery_id)


def claim(db: sqlite3.Connection, *, now: int, lease_seconds: int, max_attempts: int) -> MailJob | None:
    db.execute(
        _FINISH + """ WHERE status IN ('queued', 'sending') AND expires_at <= :now
            AND (lease_until IS NULL OR lease_until <= :now)""",
        {"status": "failed", "now": now},
    )
    db.execute(
        _FINISH + """ WHERE attempts >= :max_attempts
            AND (status = 'queued' OR (status = 'sending' AND lease_until <= :now))""",
        {"status": "failed", "now": now, "max_attempts": max_attempts},
    )
    row = db.execute(
        """SELECT sender, delivery_id, COALESCE(dispatch_recipient, account.email, delivery.recipient) AS recipient,
                 subject, body_text, body_html, attempts, delivery.expires_at
        FROM mail_deliveries AS delivery
        LEFT JOIN account_email_aliases AS alias ON alias.email = delivery.recipient
        LEFT JOIN accounts AS account ON account.account_id = alias.account_id
        WHERE (status = 'queued' AND available_at <= ?) OR (status = 'sending' AND lease_until <= ?)
        ORDER BY priority DESC, available_at, sender, delivery_id LIMIT 1""",
        (now, now),
    ).fetchone()
    if row is None:
        return None
    lease_token = uuid4().hex
    db.execute(
        """UPDATE mail_deliveries
        SET status = 'sending', attempts = attempts + 1, lease_token = ?, lease_until = ?, dispatch_recipient = ?, log_recipient = ?
        WHERE sender = ? AND delivery_id = ?""",
        (lease_token, now + lease_seconds, row["recipient"], row["recipient"], row["sender"], row["delivery_id"]),
    )
    values = dict(row)
    values["attempts"] += 1
    return MailJob(**values, lease_token=lease_token)


def settle(
    db: sqlite3.Connection, job: MailJob, *, now: int, sent: bool, retry_at: int | None = None,
) -> bool:
    condition = " WHERE sender = :sender AND delivery_id = :delivery_id AND lease_token = :token"
    params = {"sender": job.sender, "delivery_id": job.delivery_id, "token": job.lease_token, "now": now}
    if not sent and retry_at is not None and retry_at < job.expires_at:
        result = db.execute(
            """UPDATE mail_deliveries SET status = 'queued', available_at = :retry_at,
                lease_token = NULL, lease_until = NULL""" + condition,
            params | {"retry_at": retry_at},
        )
    else:
        result = db.execute(
            _FINISH + condition, params | {"status": "sent" if sent else "failed"},
        )
    return result.rowcount == 1


def prune_receipts(db: sqlite3.Connection, before: int) -> None:
    db.execute("DELETE FROM mail_deliveries WHERE finished_at < ?", (before,))


def delivery_totals(db: sqlite3.Connection) -> dict:
    totals = dict.fromkeys(DELIVERY_STATUSES, 0)
    by_sender = {}
    for row in db.execute(
        "SELECT sender, status, COUNT(*) AS n FROM mail_deliveries GROUP BY sender, status ORDER BY sender",
    ):
        totals[row["status"]] += row["n"]
        counts = by_sender.setdefault(row["sender"], dict.fromkeys(DELIVERY_STATUSES, 0))
        counts[row["status"]] = row["n"]
    return {
        "delivery_counts": totals,
        "by_sender": [{"sender": sender, **counts} for sender, counts in by_sender.items()],
    }


def list_deliveries(
    db: sqlite3.Connection, *, sender: DeliverySender | None, status: DeliveryStatus | None, limit: int, offset: int,
    terminal_only: bool = False, platform: str | None = None, search: str = "",
) -> dict:
    where = ["status IN ('sent', 'failed', 'canceled')"] if terminal_only else []
    params = {"limit": limit, "offset": offset}
    fields = "delivery_id, sender, status, attempts, available_at, finished_at"
    # Queue management and log access are separate permissions.
    if terminal_only:
        fields += ", COALESCE(source_platform,sender) AS platform, log_recipient AS recipient_email, log_subject AS subject"
        if platform:
            where.append("COALESCE(source_platform,sender) = :platform")
            params["platform"] = platform
        if search.strip():
            where.append("""(instr(lower(log_recipient),:q)>0 OR instr(lower(log_subject),:q)>0
                            OR instr(lower(delivery_id),:q)>0)""")
            params["q"] = search.strip().lower()
    if sender is not None:
        where.append("sender = :sender")
        params["sender"] = sender
    if status is not None:
        where.append("status = :status")
        params["status"] = status
    predicate = " WHERE " + " AND ".join(where) if where else ""
    count = db.execute("SELECT COUNT(*) FROM mail_deliveries" + predicate, params).fetchone()[0]
    rows = db.execute(
        "SELECT " + fields + " FROM mail_deliveries" + predicate
        + " ORDER BY COALESCE(finished_at, available_at) DESC, sender, delivery_id LIMIT :limit OFFSET :offset",
        params,
    )
    return {"items": [dict(row) for row in rows], "total_count": count}


def lookup_queued(db: sqlite3.Connection, search: str, limit: int, now: int) -> dict:
    predicate = " WHERE status = 'queued' AND expires_at > ? AND (instr(lower(delivery_id), ?) > 0 OR instr(sender, ?) > 0)"
    query = search.strip().lower()
    params = (now, query, query)
    total = db.execute("SELECT COUNT(*) FROM mail_deliveries" + predicate, params).fetchone()[0]
    rows = db.execute("SELECT delivery_id,sender,status FROM mail_deliveries" + predicate
                      + " ORDER BY available_at,sender,delivery_id LIMIT ?", (*params, limit))
    return {"items": [dict(row) for row in rows], "total_count": total}

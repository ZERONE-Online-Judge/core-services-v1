"""Store common contact inquiries and enqueue replies in the same transaction."""

import sqlite3
from datetime import datetime, timezone
from typing import Literal
from uuid import uuid4

from . import mail
from .settings import Settings

ContactService = Literal["common", "home", "contest", "editor", "sso", "problems", "admin"]

_SELECT = """
SELECT contact_inquiry_id, service, title, sender_name, sender_email, body, status,
       created_at, answer_body, answered_at, answered_by_email
FROM contact_inquiries
"""


def _record(row: sqlite3.Row) -> dict:
    value = dict(row)
    for field in ("created_at", "answered_at"):
        if value[field] is not None:
            value[field] = datetime.fromtimestamp(value[field], timezone.utc).isoformat()
    value["updated_at"] = value["answered_at"] or value["created_at"]
    value["answered_by"] = value["answered_by_email"]
    return value


def create(
    db: sqlite3.Connection, settings: Settings, *, service: ContactService, title: str,
    name: str, email: str, message: str, now: int,
) -> str:
    inquiry_id = str(uuid4())
    db.execute(
        "INSERT INTO contact_inquiries(contact_inquiry_id, service, title, sender_name, sender_email, body, created_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (inquiry_id, service, title, name, email, message, now),
    )
    admin_origin = settings.client_origins.get("admin")
    if admin_origin and mail.configured(settings):
        for administrator in db.execute("SELECT email FROM accounts WHERE is_service_master = 1 AND email = ?",
                                        (settings.service_master_email,)):
            mail.enqueue(
                db, sender="sso", delivery_id="inquiry-new-" + uuid4().hex,
                recipient=administrator["email"], source_platform=service,
                subject="[ZOJ] 서비스 문의가 접수되었습니다",
                body_text=f"통합 관리자에서 새 문의를 확인해 주세요.\n\n{admin_origin}/admin/inquiries?service={service}",
            )
    return inquiry_id


def list_inquiries(
    db: sqlite3.Connection, *, service: ContactService | None, limit: int, offset: int,
) -> dict:
    predicate = " WHERE service = ?" if service else ""
    params = (service,) if service else ()
    total = db.execute("SELECT COUNT(*) FROM contact_inquiries" + predicate, params).fetchone()[0]
    rows = db.execute(
        _SELECT + predicate + " ORDER BY created_at DESC, contact_inquiry_id DESC LIMIT ? OFFSET ?",
        (*params, limit, offset),
    )
    return {"items": [_record(row) for row in rows], "total_count": total}


def get_inquiry(db: sqlite3.Connection, inquiry_id: str) -> sqlite3.Row | None:
    return db.execute(_SELECT + " WHERE contact_inquiry_id = ?", (inquiry_id,)).fetchone()


def lookup_pending(db: sqlite3.Connection, search: str, limit: int) -> dict:
    predicate = " WHERE status = 'pending' AND (instr(lower(title), ?) > 0 OR instr(lower(contact_inquiry_id), ?) > 0)"
    query = search.strip().lower()
    args = (query, query)
    total = db.execute("SELECT COUNT(*) FROM contact_inquiries" + predicate, args).fetchone()[0]
    rows = db.execute("SELECT contact_inquiry_id,title,service,status FROM contact_inquiries" + predicate
                      + " ORDER BY created_at DESC,contact_inquiry_id LIMIT ?", (*args, limit))
    return {"items": [dict(row) for row in rows], "total_count": total}


def answer(
    db: sqlite3.Connection, inquiry: sqlite3.Row, body: str, administrator: str, now: int,
) -> dict:
    if inquiry["answer_body"] == body:
        return _record(inquiry)
    mail.enqueue(
        db, sender="sso", delivery_id="inquiry-answer-" + uuid4().hex, recipient=inquiry["sender_email"],
        source_platform=inquiry["service"], subject=f"[ZOJ] 문의 답변: {inquiry['title']}"[:255],
        body_text=f"{inquiry['sender_name']}님, 안녕하세요.\n문의에 대한 답변입니다.\n\n{body}",
    )
    db.execute(
        "UPDATE contact_inquiries SET status = 'answered', answer_body = ?, answered_at = ?, answered_by_email = ? "
        "WHERE contact_inquiry_id = ?",
        (body, now, administrator, inquiry["contact_inquiry_id"]),
    )
    return _record(get_inquiry(db, inquiry["contact_inquiry_id"]))

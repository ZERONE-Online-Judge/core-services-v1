"""Core's service-wide authorization and administrative account changes."""

import json
import sqlite3

from .store import is_canonical_master
from .avatars import DEFAULT_ORIGIN, avatar_url

_GROUPS = {
    "관리자 홈": {"overview.view": "운영 현황 보기", "analytics.view": "통계 보기"},
    "계정": {"users.view": "사용자 조회", "users.update": "계정 수정", "users.suspend": "계정 정지",
             "users.unsuspend": "정지 해제"},
    "대회": {"contest.view": "대회 목록 보기", "contest.create": "대회 생성", "contest.owner.assign": "대회 총괄 배정",
             "contest.admin.view": "운영 화면 보기", "contest.update": "대회 수정", "contest.delete": "대회 삭제"},
    "공지": {"notices.view": "공지 조회", "notices.create": "공지 작성", "notices.update": "공지 수정",
             "notices.delete": "공지 삭제"},
    "기록·이메일": {"audit_log.view": "운영 로그 보기", "access_log.view": "접속 로그 보기",
                     "mail.logs.view": "이메일 로그 보기", "mail.delivery.view": "이메일 전송 현황 보기",
                     "mail.delivery.manage": "이메일 발송 관리"},
    "채점": {"judge.queue.view": "채점 현황 보기", "judge.server.view": "채점기 보기", "judge.server.update": "채점기 관리",
             "judge.policy.update": "채점 대기열 정책 수정", "judge.job.cancel": "채점 작업 취소",
             "judge.inspection.view": "제출 코드·비공개 테스트 조회", "judge.inspection.rejudge": "채점 로그에서 개별 재채점"},
    "문의": {"inquiries.view": "문의 조회", "inquiries.update": "문의 답변"},
    "에디터": {"editor.projects.view": "에디터 프로젝트 조회"},
    "문제집": {"problems.review.view": "문제 검토 보기", "problems.review.decide": "문제 검토 결정",
              "problems.content.view": "공개 문제 지문 조회", "problems.content.update": "공개 문제 지문 수정",
              "problems.judge.view": "테스트·채점 설정 조회", "problems.judge.update": "테스트·채점 설정 수정",
              "problems.rejudge": "문제 제출 재채점"},
}
_DESCRIPTIONS = {
    "judge.inspection.view": "채점 현황 보기와 함께 선택하면 대회와 문제집의 제출 원본과 비공개 입출력을 열람할 수 있습니다.",
    "judge.inspection.rejudge": "채점 현황 보기와 비공개 테스트 조회 권한이 필요합니다. 문제집은 새 판정을 자동 반영하고 대회는 승인 후 반영합니다.",
}
PERMISSION_CATALOG = tuple({"code": code, "label": label, "group": group,
                            **({"description": _DESCRIPTIONS[code]} if code in _DESCRIPTIONS else {})}
                           for group, items in _GROUPS.items() for code, label in items.items())
PERMISSIONS = frozenset(entry["code"] for entry in PERMISSION_CATALOG)
ACCOUNT_LOOKUP_PERMISSIONS = ("users.update", "users.suspend", "users.unsuspend", "contest.owner.assign")


def grants(db: sqlite3.Connection, account_id: str) -> list[str]:
    return [row["permission"] for row in db.execute(
        "SELECT permission FROM service_operator_grants WHERE account_id = ? ORDER BY permission", (account_id,),
    ) if row["permission"] in PERMISSIONS]


def account_permissions(db: sqlite3.Connection, account: sqlite3.Row, master_email: str) -> list[str]:
    return sorted(PERMISSIONS) if is_canonical_master(account, master_email) else grants(db, account["account_id"])


def can_access_admin(db: sqlite3.Connection, account: sqlite3.Row, master_email: str) -> bool:
    return bool(account["handle"] and account["suspended_at"] is None
                and account_permissions(db, account, master_email))


def operator(db: sqlite3.Connection, account: sqlite3.Row, master_email: str,
             avatar_origin: str = DEFAULT_ORIGIN) -> dict:
    return {**{key: account[key] for key in ("account_id", "email", "display_name", "handle")},
            "permissions": grants(db, account["account_id"]), "suspended": account["suspended_at"] is not None,
            "can_access_admin": can_access_admin(db, account, master_email),
            "avatar_emoji": account["avatar_emoji"], "avatar_url": avatar_url(account, avatar_origin)}


def list_operators(db: sqlite3.Connection, master_email: str, avatar_origin: str = DEFAULT_ORIGIN) -> dict:
    rows = db.execute("""
        SELECT a.* FROM accounts AS a WHERE a.email != ? AND EXISTS (
            SELECT 1 FROM service_operator_grants AS g WHERE g.account_id = a.account_id
        ) ORDER BY a.email, a.account_id
    """, (master_email,)).fetchall()
    items = [operator(db, row, master_email, avatar_origin) for row in rows]
    return {"items": items, "total_count": len(items)}


def set_grants(db: sqlite3.Connection, account_id: str, permissions: set[str]) -> None:
    db.execute("DELETE FROM service_operator_grants WHERE account_id = ?", (account_id,))
    db.executemany("INSERT INTO service_operator_grants(account_id,permission) VALUES (?,?)",
                   ((account_id, permission) for permission in sorted(permissions)))


def lookup_accounts(db: sqlite3.Connection, search: str, limit: int, master_email: str,
                    avatar_origin: str = DEFAULT_ORIGIN) -> dict:
    search = search.strip().lower()
    if not search:
        return {"items": [], "total_count": 0}
    substring = "%" + search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
    fields = ("account_id", "email", "display_name", "handle")
    predicate = " OR ".join(f"{column} LIKE ? ESCAPE '\\'" for column in fields)
    params = (substring,) * len(fields)
    count = db.execute(f"SELECT count(*) FROM accounts WHERE {predicate}", params).fetchone()[0]
    rows = db.execute(f"""
        SELECT account_id,email,display_name,handle,is_service_master,suspended_at,avatar_emoji,avatar_version FROM accounts
        WHERE {predicate}
        ORDER BY (account_id = ? OR email = ? OR handle = ?) DESC, email LIMIT ?
    """, (*params, search, search, search, limit))
    items = [{**{field: row[field] for field in fields}, "is_service_master": is_canonical_master(row, master_email),
              "can_access_admin": can_access_admin(db, row, master_email),
              "avatar_emoji": row["avatar_emoji"], "avatar_url": avatar_url(row, avatar_origin),
              "suspended": row["suspended_at"] is not None} for row in rows]
    return {"items": items, "total_count": count}


def record_admin_change(db: sqlite3.Connection, actor: str, subject: str, action: str, now: int, **details) -> None:
    db.execute("""
        INSERT INTO admin_identity_audit(actor_account_id,subject_account_id,action,occurred_at,details)
        VALUES (?,?,?,?,?)
    """, (actor, subject, action, now, json.dumps(details, ensure_ascii=False)))


def alias_account_id(db: sqlite3.Connection, email: str) -> str | None:
    alias = db.execute("SELECT account_id FROM account_email_aliases WHERE email = ?", (email,)).fetchone()
    return alias["account_id"] if alias else None


def change_email(db: sqlite3.Connection, account: sqlite3.Row, email: str, now: int) -> None:
    account_id, previous = account["account_id"], account["email"]
    db.execute("DELETE FROM account_email_aliases WHERE email = ? AND account_id = ?", (email, account_id))
    db.execute("INSERT INTO account_email_aliases(email,account_id) VALUES (?,?)", (previous, account_id))
    db.execute("UPDATE accounts SET membership_email = COALESCE(membership_email,email), email = ? WHERE account_id = ?",
               (email, account_id))
    clear_login_proofs(db, account_id, [previous, email], now)


def clear_login_proofs(db: sqlite3.Connection, account_id: str, emails: list[str], now: int) -> None:
    db.execute("DELETE FROM sessions WHERE account_id = ?", (account_id,))
    db.execute("DELETE FROM trusted_login_environments WHERE account_id = ?", (account_id,))
    db.execute("DELETE FROM login_transfers WHERE account_id = ?", (account_id,))
    db.execute("DELETE FROM passkey_challenges WHERE account_id = ?", (account_id,))
    db.executemany("DELETE FROM otp_challenges WHERE email = ?", ((email,) for email in emails))
    db.executemany("""
        UPDATE mail_deliveries SET status = 'canceled', finished_at = ?, recipient = NULL,
            dispatch_recipient = NULL, subject = NULL, body_html = NULL, body_text = NULL
        WHERE sender = 'sso' AND recipient = ? AND status = 'queued' AND priority = 100
    """, ((now, email) for email in emails))


def suspend(db: sqlite3.Connection, account: sqlite3.Row, reason: str, now: int) -> None:
    account_id = account["account_id"]
    db.execute("UPDATE accounts SET suspension_reason = ?, suspended_at = ? WHERE account_id = ?",
               (reason, now, account_id))
    db.execute("""
        INSERT INTO suspended_sessions(session_id,token_hash,account_id,expires_at)
        SELECT session_id,token_hash,account_id,expires_at FROM sessions WHERE account_id = ? AND expires_at > ?
    """, (account_id, now))
    db.execute("""
        INSERT INTO suspended_client_sessions(session_id,client)
        SELECT c.session_id,c.client FROM client_sessions AS c JOIN suspended_sessions AS s USING(session_id)
        WHERE s.account_id = ? AND EXISTS(SELECT 1 FROM sessions AS a WHERE a.session_id = c.session_id)
    """, (account_id,))
    db.execute("""
        INSERT INTO suspended_access_tokens(token_hash,session_id,client,expires_at)
        SELECT t.token_hash,t.session_id,t.client,t.expires_at FROM access_tokens AS t JOIN suspended_sessions AS s USING(session_id)
        WHERE s.account_id = ? AND t.expires_at > ?
    """, (account_id, now))
    clear_login_proofs(db, account_id, [account["email"]], now)


def unsuspend(db: sqlite3.Connection, account_id: str) -> None:
    db.execute("DELETE FROM suspended_sessions WHERE account_id = ?", (account_id,))
    db.execute("UPDATE accounts SET suspension_reason = NULL, suspended_at = NULL WHERE account_id = ?", (account_id,))


def suspended_reason(db: sqlite3.Connection, now: int, *, browser_hash: str | None = None,
                     session_id: str | None = None, access_hash: str | None = None, client: str | None = None) -> str | None:
    if browser_hash:
        source, match, values = "", "s.token_hash = ?", (browser_hash,)
    elif session_id and client:
        source, match, values = "JOIN suspended_client_sessions AS c USING(session_id)", "s.session_id = ? AND c.client = ?", (session_id, client)
    elif access_hash and client:
        source, match, values = "JOIN suspended_access_tokens AS t USING(session_id)", "t.token_hash = ? AND t.client = ? AND t.expires_at > ?", (access_hash, client, now)
    else:
        return None
    row = db.execute(f"""
        SELECT a.suspension_reason FROM suspended_sessions AS s JOIN accounts AS a USING(account_id) {source}
        WHERE {match} AND s.expires_at > ? AND a.suspended_at IS NOT NULL
    """, (*values, now)).fetchone()
    return row["suspension_reason"] if row else None

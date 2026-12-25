import hashlib
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from fastapi.testclient import TestClient

from zoj_sso import mail, resend_usage
from zoj_sso.credentials import hash_password
from zoj_sso.directory import account_detail
from zoj_sso.main import COOKIE, create_app
from zoj_sso.settings import Settings
from zoj_sso.store import (
    ACCOUNT_ACTIVITY_RETENTION_SECONDS,
    connect,
    digest,
    initialize,
    prune_account_activity,
)

ORIGIN = "https://sso.zoj.kr"
ADMIN_ORIGIN = "https://admin.zoj.kr"
ORIGINS = {
    "contest": "https://contest.zoj.kr",
    "editor": "https://editor.zoj.kr",
    "problems": "https://problems.zoj.kr",
}
SECRETS = {client: client * 12 for client in ORIGINS}
EMAIL = "test.identity@example.org"
PASSWORD = "Password1!"
BROWSER = {"Origin": ORIGIN}


@pytest.fixture
def service(tmp_path):
    settings = Settings(
        database_path=tmp_path / "identity.sqlite3",
        public_origin=ORIGIN,
        client_origins={**ORIGINS, "admin": ADMIN_ORIGIN},
        client_secrets=SECRETS,
        service_master_email=EMAIL,
        allow_demo_otp=True,
        passkey_rp_id="zoj.kr",
    )
    with TestClient(create_app(settings), base_url=ORIGIN, client=("192.0.2.1", 50000)) as client:
        yield client, settings


def service_auth(client):
    return {"Authorization": "Bearer " + SECRETS[client]}


def call(browser, client, action, body=None):
    return browser.post(
        f"/api/services/{client}/{action}",
        json=body,
        headers=service_auth(client),
    )


def otp(browser, *, identifier=EMAIL, client="contest", path="/contests/19"):
    otp = browser.post("/api/auth/otp/request", headers=BROWSER, json={
        "identifier": identifier, "client": client, "next": path,
    })
    assert otp.status_code == 200, otp.text
    challenge = otp.json()["data"]
    result = browser.post("/api/auth/otp/verify", headers=BROWSER, json={
        "challenge_id": challenge["challenge_id"], "code": challenge["demo_code"],
    })
    assert result.status_code == 200, result.text
    assert COOKIE + "=" in result.headers["set-cookie"]
    assert "HttpOnly" in result.headers["set-cookie"]
    return result


def set_handle(browser, handle):
    response = browser.put("/api/account/profile", headers=BROWSER, json={"handle": handle})
    assert response.status_code == 200, response.text
    return response.json()["data"]


def test_otp_opens_all_services_and_checks_audience(service):
    browser, settings = service
    signed = otp(browser)
    session_token = browser.cookies.get(COOKIE)
    assert session_token not in signed.text
    assert "no-store" in signed.headers["cache-control"]
    pending = call(browser, "problems", "session", {"session_token": session_token, "issue_access_token": True})
    assert pending.status_code == 401
    assert pending.json()["error"]["code"] == "authentication_required"
    assert set_handle(browser, "test_identity")["handle"] == "test_identity"
    data = call(browser, "problems", "session", {
        "session_token": session_token, "issue_access_token": True,
    }).json()["data"]
    token = data["access_token"]
    session_id = data["session_id"]
    assert data["email"] == EMAIL
    assert data["handle"] == "test_identity"
    assert not data["is_service_master"]
    assert data["access_expires_at"] <= data["expires_at"]
    assert call(browser, "editor", f"sessions/{session_id}/introspect").status_code == 401
    assert call(browser, "problems", "access-token/introspect", {"access_token": token}).status_code == 200
    assert call(browser, "editor", "access-token/introspect", {"access_token": token}).status_code == 401
    assert call(browser, "contest", "session", {"session_token": session_token}).status_code == 200
    assert call(browser, "contest", f"sessions/{session_id}/introspect").status_code == 200
    with connect(settings.database_path, write=True):
        assert call(browser, "contest", "session", {"session_token": session_token}).status_code == 200
    with connect(settings.database_path) as db:
        assert db.execute("SELECT token_hash FROM sessions").fetchone()[0] == digest(session_token)
        assert db.execute("SELECT token_hash FROM access_tokens").fetchone()[0] == digest(token)
    assert call(browser, "editor", "logout", {"session_token": session_token}).json()["data"]["revoked"]
    assert call(browser, "contest", f"sessions/{session_id}/introspect").status_code == 401
    assert call(browser, "problems", "access-token/introspect", {"access_token": token}).status_code == 401
    assert call(browser, "problems", "session", {"session_token": session_token}).status_code == 401


def test_admin_key_only_checks_and_revokes_active_master_sessions(tmp_path):
    settings = Settings(
        _env_file=None,
        database_path=tmp_path / "identity.sqlite3",
        public_origin=ORIGIN,
        client_origins={**ORIGINS, "admin": "https://admin.zoj.kr"},
        client_secrets=SECRETS,
        admin_client_secret="dedicated-admin-test-key" * 2,
        service_master_email=EMAIL,
        allow_demo_otp=True,
    )
    admin_headers = {"Authorization": "Bearer " + settings.admin_client_secret.get_secret_value()}
    with TestClient(create_app(settings), base_url=ORIGIN) as browser:
        otp(browser, client="admin", path="/")
        payload = {"session_token": browser.cookies.get(COOKIE)}
        session_path = "/api/internal/admin/session"
        unauthorized = browser.post(session_path, headers=service_auth("contest"), json=payload)
        assert unauthorized.status_code == 401
        assert unauthorized.json()["error"]["code"] == "admin_client_unauthorized"
        assert browser.post(session_path, headers=admin_headers, json=payload).status_code == 403
        assert browser.post("/api/internal/admin/logout", headers=admin_headers, json=payload).status_code == 403
        assert browser.get("/api/account").status_code == 200

        with connect(settings.database_path, write=True) as db:
            db.execute("UPDATE accounts SET is_service_master = 1 WHERE email = ?", (EMAIL,))

        assert browser.post(session_path, headers=admin_headers, json=payload).status_code == 401
        set_handle(browser, "service_master")
        account = browser.post(session_path, headers=admin_headers, json=payload).json()["data"]
        assert account["email"] == EMAIL and account["is_service_master"] is True
        assert "session_id" not in account
        assert browser.post("/api/services/admin/session", headers=admin_headers, json=payload).status_code == 401
        assert browser.post("/api/services/contest/session", headers=admin_headers, json=payload).status_code == 401
        assert browser.post("/api/internal/admin/logout", headers=admin_headers, json=payload).json()["data"]["revoked"]
        assert browser.post(session_path, headers=admin_headers, json=payload).status_code == 401
        assert browser.get("/api/account").status_code == 401


def test_user_directory_requires_registered_master_and_preserves_safe_activity(tmp_path):
    admin_email = "directory-admin@example.org"
    settings = Settings(
        _env_file=None,
        database_path=tmp_path / "identity.sqlite3",
        public_origin=ORIGIN,
        client_origins={**ORIGINS, "admin": ADMIN_ORIGIN},
        client_secrets=SECRETS,
        admin_client_secret="dedicated-admin-test-key" * 2,
        service_master_email=admin_email,
        allow_demo_otp=True,
    )
    headers = {"Authorization": "Bearer " + settings.admin_client_secret.get_secret_value()}
    path = "/api/internal/admin/users"
    with TestClient(create_app(settings), base_url=ORIGIN) as browser:
        otp(browser, client="editor", path="/private-editor-route")
        subject_token = browser.cookies.get(COOKIE)
        subject_id = set_handle(browser, "target_user")["account_id"]
        assert browser.put("/api/account/onboarding/password", headers=BROWSER, json={"password": PASSWORD}).status_code == 200
        for _ in range(2):
            assert call(browser, "editor", "session", {"session_token": subject_token, "issue_access_token": True}).status_code == 200
        assert call(browser, "contest", "session", {"session_token": subject_token}).status_code == 200
        assert browser.post(path, headers=headers, json={"session_token": subject_token}).status_code == 403
        assert browser.post(f"{path}/{subject_id}", headers=headers, json={"session_token": subject_token}).status_code == 403
        actor_path = "/api/internal/admin/judge-actors"
        actor_references = {"account_ids": [subject_id], "emails": [EMAIL.upper(), "invalid"]}
        assert browser.post(actor_path, headers=headers, json={
            "session_token": subject_token, **actor_references,
        }).status_code == 403

        browser.cookies.clear()
        otp(browser, identifier=admin_email, client="admin", path="/")
        payload = {"session_token": browser.cookies.get(COOKIE)}
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            db.execute("UPDATE accounts SET is_service_master = 1 WHERE email = ?", (admin_email,))
            db.execute(
                "INSERT INTO passkeys (credential_id,account_id,public_key,name,created_at) VALUES (?,?,?,?,?)",
                ("opaque-credential-id", subject_id, "opaque-public-key", "private-key-label", now),
            )
        assert browser.post(path, headers=headers, json=payload).status_code == 401
        set_handle(browser, "directory_admin")
        assert browser.post(path, headers=service_auth("editor"), json=payload).status_code == 401
        assert browser.post(actor_path, headers=service_auth("editor"), json=payload | actor_references).status_code == 401
        actors = browser.post(actor_path, headers=headers, json=payload | actor_references)
        assert actors.status_code == 200 and actors.headers["cache-control"] == "no-store"
        values = actors.json()["data"]
        assert values["by_email"][EMAIL] == values["by_id"][subject_id]
        assert values["by_id"][subject_id]["handle"] == "target_user"
        assert set(values["by_id"][subject_id]) == {"account_id", "display_name", "handle", "can_access_admin"}
        assert values["by_id"][subject_id]["can_access_admin"] is False
        assert browser.post(path, json=payload).status_code == 401
        assert browser.post(path, headers=headers, json={**payload, "limit": 101}).status_code == 422

        def request(route="", **filters):
            response = browser.post(f"{path}{route}", headers=headers, json=payload | filters)
            assert response.status_code == 200, response.text
            assert response.headers["cache-control"] == "no-store"
            return response.json()["data"]

        full = request()
        assert full["total_count"] == 2
        assert request(limit=1, offset=1)["items"] == full["items"][1:]
        assert request(search=EMAIL.upper())["total_count"] == 1
        assert request(search="target_user")["total_count"] == 1
        assert request(search="target%user") == {"items": [], "total_count": 0}
        assert request(search="target_user", password="unset")["total_count"] == 0
        assert request(password="set", passkey="set")["items"][0]["account_id"] == subject_id
        assert request(password="unset", passkey="unset")["items"][0]["handle"] == "directory_admin"
        active = request(f"/{subject_id}")
        assert active["email"] == EMAIL
        assert active["password_configured"] is True
        assert active["passkey_count"] == 1
        assert active["created_at"] <= active["last_auth_at"] <= active["last_activity_at"]
        assert len(active["sessions"]) == 1
        assert set(active["sessions"][0]) == {"created_at", "auth_at", "expires_at", "clients"}
        assert active["sessions"][0]["clients"] == ["contest", "editor"]
        assert [(entry["action"], entry["client"]) for entry in active["events"]] == [
            ("service_linked", "contest"), ("service_linked", "editor"),
            ("password_set", None), ("otp_login", "editor"),
        ]
        assert not any(secret in repr(active) for secret in (
            "opaque-credential-id", "opaque-public-key", "private-key-label", "private-editor-route", subject_token,
            "password_hash", "token_hash", "session_id",
        ))
        assert call(browser, "editor", "logout", {"session_token": subject_token}).status_code == 200
        ended = request(f"/{subject_id}")
        assert ended["sessions"] == []
        assert ended["last_auth_at"] == active["last_auth_at"]
        assert ended["events"][0]["action"] == "logout"
        assert browser.post(path + "/missing", headers=headers, json=payload).status_code == 404
        assert browser.post("/api/internal/admin/logout", headers=headers, json=payload).status_code == 200
        assert browser.post(path, headers=headers, json=payload).status_code == 401


def test_directory_preserves_existing_sessions_and_prunes_old_history(tmp_path):
    path = tmp_path / "identity.sqlite3"
    now = int(time.time())
    initialize(path)
    with connect(path, write=True) as db:
        db.execute(
            "INSERT INTO accounts (account_id,email,display_name,created_at) VALUES (?,?,?,?)",
            ("legacy-user", EMAIL, "Legacy User", now - 1000),
        )
        db.execute(
            "INSERT INTO sessions (session_id,account_id,token_hash,created_at,expires_at,auth_at) VALUES (?,?,?,?,?,?)",
            ("legacy-session-id", "legacy-user", "legacy-token-hash", now - 200, now + 500, now - 200),
        )
        db.execute(
            "INSERT INTO client_sessions (session_id,client) VALUES (?,?)", ("legacy-session-id", "editor"),
        )
        db.execute(
            "INSERT INTO account_activity (account_id,occurred_at,action) VALUES (?,?,?)",
            ("legacy-user", now - ACCOUNT_ACTIVITY_RETENTION_SECONDS, "otp_login"),
        )
        legacy = account_detail(db, "legacy-user", now, EMAIL)
        assert legacy["handle"] is None
        assert legacy["last_activity_at"] == now - 200
        assert legacy["sessions"] == [{
            "created_at": now - 200, "auth_at": now - 200, "expires_at": now + 500, "clients": ["editor"],
        }]
        assert legacy["events"] == []
        prune_account_activity(db, now)
        assert db.execute("SELECT COUNT(*) FROM account_activity").fetchone()[0] == 0


def test_core_admin_mail_checks_scope_and_returns_only_safe_counters(tmp_path, monkeypatch):
    provider_key = "mock-read-key"
    settings = Settings(
        _env_file=None,
        database_path=tmp_path / "identity.sqlite3",
        public_origin=ORIGIN,
        client_origins={**ORIGINS, "admin": ADMIN_ORIGIN},
        client_secrets=SECRETS,
        admin_client_secret="dedicated-admin-test-key" * 2,
        service_master_email=EMAIL,
        allow_demo_otp=True,
        mail_provider="resend",
        resend_api_url="https://resend.example.org/api/emails/",
        resend_api_key=provider_key,
    )
    headers = {"Authorization": "Bearer " + settings.admin_client_secret.get_secret_value()}
    deliveries_path = "/api/internal/admin/mail/deliveries"
    usage_path = "/api/internal/admin/mail/usage"
    real_client = httpx.Client
    upstream_calls = []

    def provider(request):
        assert request.headers["authorization"] == f"Bearer {provider_key}"
        upstream_calls.append(request.url.path)
        if request.url.path == "/api/usage":
            counts = {"sent": 2, "received": 1, "used": 3, "limit": 100, "internal_message": "provider-private"}
            return httpx.Response(200, json={"emails": {"daily": counts, "monthly": counts}})
        assert request.url.params["timezone"] == "Asia/Seoul"
        return httpx.Response(403, json={"message": f"provider-private {provider_key}"})

    def mock_provider_client(**kwargs):
        assert kwargs["trust_env"] is False
        assert kwargs["follow_redirects"] is False
        return real_client(transport=httpx.MockTransport(provider), **kwargs)

    monkeypatch.setattr(resend_usage.httpx, "Client", mock_provider_client)
    with TestClient(create_app(settings), base_url=ORIGIN) as browser:
        otp(browser, client="admin", path="/")
        set_handle(browser, "directory_admin")
        payload = {"session_token": browser.cookies.get(COOKIE)}
        for path in (deliveries_path, usage_path):
            assert browser.post(path, headers=headers, json=payload).status_code == 403
            assert browser.post(path, headers=service_auth("editor"), json=payload).status_code == 401
        assert upstream_calls == []
        with connect(settings.database_path, write=True) as db:
            db.execute("UPDATE accounts SET is_service_master = 1 WHERE email = ?", (EMAIL,))
            for sender in ("sso", "contest", "editor"):
                mail.enqueue(
                    db, sender=sender, delivery_id="test-" + sender,
                    recipient="private-recipient@example.org", subject="private-subject",
                    body_text="private-body", body_html="<p>private-html</p>",
                )
            mail.cancel(db, "contest", "test-contest")

        usage = browser.post(usage_path, headers=headers, json=payload)
        assert usage.status_code == 200
        counters = usage.json()["data"]
        assert counters["delivery_counts"] == {"queued": 2, "sending": 0, "sent": 0, "failed": 0, "canceled": 1}
        assert next(row for row in counters["by_sender"] if row["sender"] == "contest")["canceled"] == 1
        assert counters["quota"]["daily"]["used"] == 3 and counters["weekly"]["status"] == "error"
        assert provider_key not in usage.text and "provider-private" not in usage.text
        assert browser.post(usage_path, headers=headers, json=payload).status_code == 200
        assert upstream_calls == ["/api/usage", "/api/emails/metrics"]

        result = browser.post(deliveries_path, headers=headers, json=payload | {
            "status": "queued", "limit": 1, "offset": 1,
        })
        data = result.json()["data"]
        assert result.headers["cache-control"] == "no-store"
        assert data["total_count"] == 2 and len(data["items"]) == 1
        assert set(data["items"][0]) == {"delivery_id", "sender", "status", "attempts", "available_at", "finished_at"}
        assert all(secret not in result.text for secret in ("private-", "lease_token", "payload_hash"))
        assert browser.post(deliveries_path, headers=headers, json=payload | {
            "sender": "contest", "status": "queued",
        }).json()["data"] == {"items": [], "total_count": 0}
        assert browser.post(deliveries_path, headers=headers, json=payload | {"sender": "unknown"}).status_code == 422


def test_contact_cors_inbox_and_duplicate_safe_reply(tmp_path, monkeypatch):
    settings = Settings(
        _env_file=None,
        database_path=tmp_path / "identity.sqlite3",
        public_origin=ORIGIN,
        client_origins={**ORIGINS, "admin": ADMIN_ORIGIN},
        client_secrets=SECRETS,
        admin_client_secret="dedicated-admin-test-key" * 2,
        service_master_email=EMAIL,
        allow_demo_otp=True,
        smtp_host="smtp.example.org",
        smtp_from_email="support@example.org",
    )
    admin_headers = {"Authorization": "Bearer " + settings.admin_client_secret.get_secret_value()}
    contact_path = "/api/public/contact-inquiries"
    admin_path = "/api/internal/admin/inquiries"
    editor_origin = {"Origin": ORIGINS["editor"]}
    inquiry = {
        "service": "editor", "name": "닉네임", "email": "recipient@example.org",
        "title": "패키지 문의", "message": "두 줄로 문의합니다.\n답변을 기다리겠습니다.",
    }
    with TestClient(create_app(settings), base_url=ORIGIN) as browser:
        foreign = {"Origin": "https://unrelated.example.org"}
        preflight = {"Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type"}
        denied = browser.options(contact_path, headers=foreign | preflight)
        assert denied.status_code == 403 and "access-control-allow-origin" not in denied.headers
        allowed = browser.options(contact_path, headers=editor_origin | preflight)
        assert allowed.status_code == 204
        assert allowed.headers["access-control-allow-origin"] == ORIGINS["editor"]
        assert allowed.headers["access-control-allow-methods"] == "POST"
        assert "access-control-allow-credentials" not in allowed.headers
        assert browser.options(contact_path, headers=editor_origin | preflight | {
            "Access-Control-Request-Headers": "authorization",
        }).status_code == 403
        assert browser.post(contact_path, json=inquiry, headers=foreign).status_code == 403
        assert browser.post(contact_path, json=inquiry).status_code == 403
        for invalid in (
            {key: value for key, value in inquiry.items() if key != "service"},
            inquiry | {"service": "unknown"},
            inquiry | {"title": "bad\r\nBcc"},
            inquiry | {"message": " "},
            inquiry | {"recipient": "arbitrary@example.org"},
        ):
            failure = browser.post(contact_path, json=invalid, headers=editor_origin)
            assert failure.status_code == 422, failure.text
            assert failure.headers["access-control-allow-origin"] == ORIGINS["editor"]
        created = browser.post(contact_path, json=inquiry, headers=editor_origin)
        assert created.status_code == 201, created.text
        identifier = created.json()["data"]["contact_inquiry_id"]
        assert created.json() == {"data": {"contact_inquiry_id": identifier}}
        assert inquiry["message"] not in created.text and inquiry["email"] not in created.text
        assert created.headers["cache-control"] == "no-store"

        otp(browser, client="admin", path="/")
        set_handle(browser, "contact_admin")
        payload = {"session_token": browser.cookies.get(COOKIE)}
        reply = admin_path + f"/{identifier}/answer"
        assert browser.post(admin_path, headers=service_auth("editor"), json=payload).status_code == 401
        assert browser.post(admin_path, headers=admin_headers, json=payload).status_code == 403
        assert browser.post(reply, headers=admin_headers, json=payload | {"answer_body": "답변"}).status_code == 403
        with connect(settings.database_path, write=True) as db:
            db.execute("UPDATE accounts SET is_service_master = 1 WHERE email = ?", (EMAIL,))
        assert browser.post(contact_path, json=inquiry | {"service": "sso"}, headers=BROWSER).status_code == 201
        listed = browser.post(admin_path, headers=admin_headers, json=payload | {"service": "editor"}).json()["data"]
        assert listed["total_count"] == 1
        record = listed["items"][0]
        assert record["contact_inquiry_id"] == identifier and record["service"] == inquiry["service"]
        assert record["body"] == inquiry["message"] and record["sender_email"] == inquiry["email"]
        assert record["status"] == "pending" and record["answer_body"] is None
        not_found = browser.post(admin_path + "/absent/answer", headers=admin_headers, json=payload | {"answer_body": "답변"})
        assert not_found.status_code == 404 and not_found.json()["error"]["code"] == "inquiry_not_found"
        assert browser.post(reply, headers=admin_headers, json=payload | {"answer_body": " "}).status_code == 422
        assert browser.post(reply, headers=admin_headers, json=payload | {
            "answer_body": "답변", "recipient": "arbitrary@example.org",
        }).status_code == 422
        answered = browser.post(reply, headers=admin_headers, json=payload | {"answer_body": "답변"})
        assert answered.status_code == 200, answered.text
        complete = answered.json()["data"]
        assert complete["status"] == "answered" and complete["answer_body"] == "답변"
        assert complete["answered_by"] == complete["answered_by_email"] == EMAIL
        duplicate = browser.post(reply, headers=admin_headers, json=payload | {"answer_body": "  답변  "})
        assert duplicate.json() == answered.json()
        with connect(settings.database_path) as db:
            queued = list(db.execute("SELECT recipient, status, body_text FROM mail_deliveries ORDER BY recipient"))
            assert len(queued) == 2
            assert queued[0]["recipient"] == inquiry["email"] and "답변" in queued[0]["body_text"]
            assert queued[1]["recipient"] == EMAIL and inquiry["email"] not in queued[1]["body_text"]
            assert all(row["status"] == "queued" for row in queued)

        monkeypatch.setattr(settings, "smtp_host", None)
        assert browser.post(reply, headers=admin_headers, json=payload | {"answer_body": "답변"}).status_code == 200
        unavailable = browser.post(reply, headers=admin_headers, json=payload | {"answer_body": "새 답변"})
        assert unavailable.status_code == 503 and unavailable.json()["error"]["code"] == "mail_unavailable"
        assert browser.post(admin_path, headers=admin_headers, json=payload | {"service": "editor"}).json()["data"]["items"][0] == complete

        for _ in range(3):
            assert browser.post(contact_path, json=inquiry, headers=editor_origin).status_code == 201
        throttled = browser.post(contact_path, json=inquiry, headers=editor_origin)
        assert throttled.status_code == 429 and throttled.headers["access-control-allow-origin"] == ORIGINS["editor"]


def test_service_profile_cannot_change_registered_handle(service):
    browser, _ = service
    otp(browser)
    token = browser.cookies.get(COOKIE)
    changed = call(browser, "editor", "profile", {
        "session_token": token, "handle": "shared_user", "display_name": "공통 이름",
    })
    assert changed.status_code == 200
    account = changed.json()["data"]
    assert account["handle"] == "shared_user"
    assert call(browser, "contest", "accounts/by-handle", {"handle": "SHARED_USER"}).json()["data"]["display_name"] == "공통 이름"
    assert call(browser, "problems", "accounts/" + account["account_id"], {}).json()["data"]["email"] == EMAIL
    assert call(browser, "contest", "profile", {"session_token": token, "handle": "different"}).json()["error"]["code"] == "handle_already_set"
    assert call(browser, "editor", "profile", {"session_token": token, "is_service_master": True}).status_code == 422
    otp(browser, identifier="SHARED_USER", client="editor", path="/projects")
    assert browser.get("/api/account").json()["data"]["handle"] == "shared_user"
    otp(browser, identifier="another.identity@example.org")
    with_conflict = call(browser, "editor", "profile", {
        "session_token": browser.cookies.get(COOKIE), "handle": "shared_user",
    })
    assert with_conflict.status_code == 409
    assert with_conflict.json()["error"]["code"] == "handle_taken"


def test_new_handle_rules_and_availability(service):
    browser, _ = service
    path = "/api/account/handle-availability"
    assert browser.post(path, headers=BROWSER, json={"handle": ".abc"}).status_code == 401

    otp(browser)
    assert browser.post(path, headers={"Origin": ORIGINS["editor"]}, json={"handle": ".abc"}).status_code == 403
    for invalid in ("abc", "a" * 17, "a" * 25, "Abcd", " abc", "abc ", "abc-", "한글abc"):
        response = browser.post(path, headers=BROWSER, json={"handle": invalid})
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "invalid_handle"
        rejected = browser.put("/api/account/profile", headers=BROWSER, json={"handle": invalid})
        assert rejected.status_code == 422
        assert rejected.json()["error"]["code"] == "invalid_handle"

    for valid in ("....", "_123", "a" * 16, "ab.c"):
        assert browser.post(path, headers=BROWSER, json={"handle": valid}).json()["data"] == {"available": True}
    assert set_handle(browser, "ab.c")["handle"] == "ab.c"
    assert browser.post(path, headers=BROWSER, json={"handle": "abcd"}).json()["data"] == {"available": True}
    assert browser.post(path, headers=BROWSER, json={"handle": "ab.c"}).json()["data"] == {"available": False}
    assert otp(browser, identifier="AB.C").json()["data"]["next"] == ORIGINS["contest"] + "/contests/19"

    otp(browser, identifier="another.handle@example.org")
    assert browser.post(path, headers=BROWSER, json={"handle": "ab.c"}).json()["data"] == {"available": False}
    taken = browser.put("/api/account/profile", headers=BROWSER, json={"handle": "ab.c"})
    assert taken.status_code == 409
    assert taken.json()["error"]["code"] == "handle_taken"


def test_handle_availability_is_rate_limited(service):
    browser, _ = service
    otp(browser)
    route = "/api/account/handle-availability"
    for _ in range(40):
        assert browser.post(route, headers=BROWSER, json={"handle": "abcd"}).status_code == 200
    limited = browser.post(route, headers=BROWSER, json={"handle": "abcd"})
    assert limited.status_code == 429
    assert limited.json()["error"]["code"] == "rate_limited"


def test_legacy_handles_keep_nonconforming_lengths_and_login(service):
    browser, settings = service
    for handle in ("old", "a" * 24):
        with connect(settings.database_path, write=True) as db:
            db.execute(
                "INSERT INTO accounts(account_id,email,display_name,handle,created_at) VALUES (?,?,?,?,?)",
                (handle, handle + "@example.org", "기존 사용자", handle, int(time.time())),
            )
        assert otp(browser, identifier=handle.upper()).json()["data"]["next"] == ORIGINS["contest"] + "/contests/19"
        assert browser.get("/api/account").json()["data"]["handle"] == handle


def test_handle_change_preserves_identity_and_enforces_thirty_days(service):
    browser, settings = service
    route = "/api/account/handle"
    interval = 30 * 24 * 60 * 60
    assert browser.put(route, headers=BROWSER, json={"handle": "new.id"}).status_code == 401
    otp(browser)
    pending = browser.put(route, headers=BROWSER, json={"handle": "new.id"})
    assert pending.status_code == 401
    assert pending.json()["error"]["code"] == "account_handle_required"

    account_id = browser.get("/api/account").json()["data"]["account_id"]
    now = int(time.time())
    encoded = hash_password(PASSWORD)
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET handle = ?, password_hash = ? WHERE account_id = ?", ("old", encoded, account_id))
        db.execute(
            "INSERT INTO accounts(account_id,email,display_name,handle,created_at) VALUES (?,?,?,?,?)",
            ("other-account", "other@example.org", "다른 사용자", "taken.id", now),
        )
        db.execute(
            "INSERT INTO passkeys(credential_id,account_id,public_key,sign_count,name,created_at) VALUES (?,?,?,?,?,?)",
            ("old-passkey", account_id, "public-key", 3, "기존 기기", now),
        )
    profile = browser.get("/api/account").json()["data"]
    assert profile["handle"] == "old"
    assert profile["handle_changed_at"] is None
    assert profile["handle_change_available_at"] is None

    token = browser.cookies.get(COOKIE)
    established = call(browser, "editor", "session", {"session_token": token}).json()["data"]
    assert established["handle_changed_at"] is None
    assert browser.put(route, json={"handle": "new.id"}).status_code == 403
    assert browser.put(route, headers={"Origin": ORIGINS["editor"]}, json={"handle": "new.id"}).status_code == 403
    assert browser.put(route, headers=BROWSER, json={"handle": "New.ID"}).json()["error"]["code"] == "invalid_handle"
    conflict = browser.put(route, headers=BROWSER, json={"handle": "taken.id"})
    assert conflict.status_code == 409
    assert conflict.json()["error"]["code"] == "handle_taken"
    assert browser.get("/api/account").json()["data"]["handle_changed_at"] is None

    response = browser.put(route, headers=BROWSER, json={"handle": "new.id"})
    assert response.status_code == 200
    changed = response.json()["data"]
    assert changed["handle"] == "new.id"
    assert changed["account_id"] == account_id
    assert changed["email"] == EMAIL
    assert changed["handle_changed_at"] >= now
    assert changed["handle_change_available_at"] == changed["handle_changed_at"] + interval
    assert browser.cookies.get(COOKIE) == token
    assert "set-cookie" not in response.headers
    assert browser.get("/api/account/passkeys").json()["data"]["items"][0]["id"] == "old-passkey"
    fresh = call(browser, "editor", "session", {"session_token": token}).json()["data"]
    assert fresh["session_id"] == established["session_id"]
    assert fresh["handle"] == "new.id"
    assert fresh["handle_changed_at"] == changed["handle_changed_at"]
    directory = call(browser, "editor", "accounts/by-handle", {"handle": "NEW.ID"}).json()["data"]
    assert directory["account_id"] == account_id and directory["handle_changed_at"] == changed["handle_changed_at"]
    assert call(browser, "editor", "accounts/by-handle", {"handle": "old"}).status_code == 404

    same = browser.put(route, headers=BROWSER, json={"handle": "new.id"})
    assert same.status_code == 409 and same.json()["error"]["code"] == "handle_unchanged"
    early = browser.put(route, headers=BROWSER, json={"handle": "second_id"})
    assert early.status_code == 409
    assert early.json()["error"]["code"] == "handle_change_cooldown"
    assert early.json()["error"]["handle_change_available_at"] == changed["handle_change_available_at"]

    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET handle_changed_at = ? WHERE account_id = ?", (int(time.time()) - interval, account_id))
    assert browser.put(route, headers=BROWSER, json={"handle": "second_id"}).status_code == 200
    signed_in = browser.post("/api/auth/password", headers=BROWSER, json={"identifier": "second_id", "password": PASSWORD})
    assert signed_in.status_code == 200
    assert browser.get("/api/account").json()["data"]["account_id"] == account_id


def test_concurrent_handle_changes_only_commit_once(service):
    browser, _ = service
    otp(browser)
    set_handle(browser, "original_id")

    def change(handle):
        return browser.put("/api/account/handle", headers=BROWSER, json={"handle": handle})

    with ThreadPoolExecutor(max_workers=2) as workers:
        results = list(workers.map(change, ("next.one", "next.two")))
    assert sorted(response.status_code for response in results) == [200, 409]
    winner = next(response.json()["data"] for response in results if response.status_code == 200)
    loser = next(response.json()["error"] for response in results if response.status_code == 409)
    assert loser["code"] == "handle_change_cooldown"
    assert loser["handle_change_available_at"] == winner["handle_change_available_at"]
    assert browser.get("/api/account").json()["data"]["handle"] == winner["handle"]


def test_legacy_password_hash_and_password_change(service):
    browser, settings = service
    salt = bytes.fromhex("aa" * 16)
    expected_hash = hashlib.pbkdf2_hmac("sha256", PASSWORD.encode(), salt, 600_000).hex()
    password_hash = f"pbkdf2-sha256-v1${600_000}${salt.hex()}${expected_hash}"
    with connect(settings.database_path, write=True) as db:
        db.execute(
            "INSERT INTO accounts(account_id,email,display_name,handle,password_hash,created_at) VALUES (?,?,?,?,?,?)",
            ("legacy-id", EMAIL, "기존 사용자", "legacy_user", password_hash, int(time.time())),
        )
    result = browser.post("/api/auth/password", headers=BROWSER, json={
        "identifier": "LEGACY_USER", "password": PASSWORD, "client": "editor", "next": "/problems/8",
    })
    assert result.status_code == 403
    assert result.json()["error"]["code"] == "additional_verification_required"
    otp(browser, client="editor", path="/problems/8")
    result = browser.post("/api/auth/password", headers=BROWSER, json={
        "identifier": "LEGACY_USER", "password": PASSWORD, "client": "editor", "next": "/problems/8",
    })
    assert result.status_code == 200
    assert browser.get("/api/account").json()["data"]["account_id"] == "legacy-id"
    previous = browser.cookies.get(COOKIE)
    otp_response = browser.post("/api/account/password/request", headers=BROWSER).json()["data"]
    changed = browser.post("/api/account/password/verify", headers=BROWSER, json={
        "challenge_id": otp_response["challenge_id"],
        "code": otp_response["demo_code"],
        "password": "Changed2!",
    })
    assert changed.status_code == 200
    assert call(browser, "contest", "session", {"session_token": previous}).status_code == 401
    assert browser.post("/api/auth/password", headers=BROWSER, json={"identifier": EMAIL, "password": PASSWORD}).status_code == 401
    assert browser.post("/api/auth/password", headers=BROWSER, json={"identifier": EMAIL, "password": "Changed2!"}).status_code == 403
    otp(browser)
    assert browser.post("/api/auth/password", headers=BROWSER, json={"identifier": EMAIL, "password": "Changed2!"}).status_code == 200


def test_existing_password_account_without_handle_resumes_login(service):
    browser, settings = service
    with connect(settings.database_path, write=True) as db:
        db.execute(
            "INSERT INTO accounts(account_id,email,display_name,password_hash,created_at) VALUES (?,?,?,?,?)",
            ("legacy-id", EMAIL, "기존 사용자", hash_password(PASSWORD), int(time.time())),
        )
    otp(browser, client="editor", path="/problems/8?version=3#statement")
    result = browser.post("/api/auth/password", headers=BROWSER, json={
        "identifier": EMAIL, "password": PASSWORD, "client": "editor", "next": "/problems/8?version=3#statement",
    })
    assert result.status_code == 200
    data = result.json()["data"]
    assert data["handle_required"] is True
    target = urlsplit(data["next"])
    assert target.path == "/register-id"
    assert parse_qs(target.query) == {"client": ["editor"], "next": ["/problems/8?version=3#statement"]}
    assert browser.get("/api/account/onboarding").json()["data"] == {"new_account": False, "password_available": False}
    assert set_handle(browser, "legacy_user")["display_name"] == "기존 사용자"
    assert browser.get("/login" + "?" + target.query, follow_redirects=False).headers["location"] == (
        ORIGINS["editor"] + "/problems/8?version=3#statement"
    )


def test_public_signup_requires_handle_and_keeps_destination(service):
    browser, _ = service
    assert browser.get("/signup", params={"client": "editor", "next": "/projects"}).status_code == 200
    anonymous = browser.get("/register-id", params={"client": "editor", "next": "/projects"}, follow_redirects=False)
    assert anonymous.headers["location"] == "/login?client=editor&next=%2Fprojects"

    path = "/projects/8?view=edit#statement"
    result = otp(browser, identifier="uninvited@example.org", client="editor", path=path).json()["data"]
    register = result["next"]
    parsed = urlsplit(register)
    assert result["handle_required"] is True
    assert parsed.path == "/register-id"
    assert parse_qs(parsed.query) == {"client": ["editor"], "next": [path]}
    assert browser.get("/login", params={"client": "editor", "next": path}, follow_redirects=False).headers["location"] == register
    assert browser.get("/signup", params={"client": "editor", "next": path}, follow_redirects=False).headers["location"] == register
    assert browser.get(register).status_code == 200
    assert browser.get("/api/browser?" + parsed.query).json()["data"]["next"] == ORIGINS["editor"] + path

    account = "/account?client=editor&next=%2Fprojects%2F8&section=password"
    direct = browser.get(account, follow_redirects=False)
    assert parse_qs(urlsplit(direct.headers["location"]).query) == {"next": [account]}
    assert browser.get("/api/account").json()["data"]["email"] == "uninvited@example.org"
    set_handle(browser, "uninvited")
    assert browser.get("/login", params={"client": "editor", "next": path}, follow_redirects=False).headers["location"] == ORIGINS["editor"] + path
    assert browser.get(account).status_code == 200


def test_login_options_select_the_existing_account_method_or_signup(service):
    browser, settings = service
    otp_email = "code-only@example.org"
    with connect(settings.database_path, write=True) as db:
        db.executemany(
            "INSERT INTO accounts(account_id,email,display_name,created_at,handle,password_hash) VALUES (?,?,?,?,?,?)",
            [
                ("password-user", EMAIL, "Password user", int(time.time()), "shared_user", hash_password(PASSWORD)),
                ("otp-user", otp_email, "OTP user", int(time.time()), "otp_user", None),
            ],
        )

    for identifier, method in [
        (EMAIL.upper(), "password"),
        (" SHARED_USER ", "password"),
        (otp_email.upper(), "otp"),
        ("OTP_USER", "otp"),
        ("new-user@example.org", "signup"),
    ]:
        response = browser.post("/api/auth/login-options", headers=BROWSER, json={
            "identifier": identifier, "client": "editor", "next": "/projects/8?view=edit#statement",
        })
        assert response.status_code == 200, response.text
        assert response.json()["data"] == {"method": method}
        assert response.headers["cache-control"] == "no-store"
        assert "set-cookie" not in response.headers

    unknown = browser.post("/api/auth/login-options", headers=BROWSER, json={"identifier": "unknown_handle"})
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "unknown_identifier"
    display = browser.post("/api/auth/login-options", headers=BROWSER, json={"identifier": "display@score.zoj.kr"})
    assert display.status_code == 422
    assert display.json()["error"]["code"] == "presentation_login_required"
    invalid = browser.post("/api/auth/login-options", headers=BROWSER, json={"identifier": "user@"})
    assert invalid.status_code == 422
    assert invalid.json()["error"]["code"] == "invalid_identifier"
    with connect(settings.database_path) as db:
        assert db.execute("SELECT count(*) FROM otp_challenges").fetchone()[0] == 0
        assert db.execute("SELECT count(*) FROM accounts").fetchone()[0] == 2
        assert db.execute("SELECT count(*) FROM sessions").fetchone()[0] == 0


def test_login_options_requires_the_sso_origin_and_limits_account_lookups(service):
    browser, _ = service
    path = "/api/auth/login-options"
    payload = {"identifier": "new-user@example.org"}
    assert browser.post(path, json=payload).status_code == 403
    assert browser.post(path, headers={"Origin": ORIGINS["editor"]}, json=payload).status_code == 403
    for _ in range(20):
        assert browser.post(path, headers=BROWSER, json=payload).status_code == 200
    limit = browser.post(path, headers=BROWSER, json={"identifier": " NEW-USER@EXAMPLE.ORG "})
    assert limit.status_code == 429
    assert limit.json()["error"]["code"] == "rate_limited"


def test_optional_signup_password_uses_fresh_one_time_email_proof(service):
    browser, settings = service
    prepare = "/api/account/onboarding"
    password_path = prepare + "/password"
    assert browser.get(prepare).status_code == 401
    assert browser.put(password_path, headers=BROWSER, json={"password": PASSWORD}).status_code == 401
    otp(browser)
    assert browser.get(prepare).json()["data"] == {"new_account": True, "password_available": False}
    assert browser.put(password_path, headers=BROWSER, json={"password": PASSWORD}).status_code == 401
    set_handle(browser, "test_signup")
    assert browser.get(prepare).json()["data"] == {"new_account": True, "password_available": True}
    assert browser.put(password_path, headers={"Origin": "https://elsewhere.test"}, json={"password": PASSWORD}).status_code == 403
    assert browser.put(password_path, headers=BROWSER, json={"password": "justletters"}).status_code == 422
    assert browser.put(password_path, headers=BROWSER, json={"password": PASSWORD}).json()["data"] == {"saved": True}
    assert browser.get(prepare).json()["data"] == {"new_account": False, "password_available": False}
    assert browser.put(password_path, headers=BROWSER, json={"password": "Changed2!"}).status_code == 409
    signed = browser.post("/api/auth/password", headers=BROWSER, json={
        "identifier": "test_signup", "password": PASSWORD, "client": "editor", "next": "/projects",
    })
    assert signed.json()["data"] == {"next": ORIGINS["editor"] + "/projects"}

    otp(browser, identifier="expired@example.org")
    set_handle(browser, "expired")
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE signup_password_enrollments SET expires_at = ?", (int(time.time()) - 1,))
    assert browser.get(prepare).json()["data"] == {"new_account": False, "password_available": False}
    assert browser.put(password_path, headers=BROWSER, json={"password": PASSWORD}).status_code == 409
    assert otp(browser, identifier="expired").json()["data"]["next"] == ORIGINS["contest"] + "/contests/19"
    assert browser.get(prepare).json()["data"] == {"new_account": False, "password_available": False}
    assert browser.put(password_path, headers=BROWSER, json={"password": PASSWORD}).status_code == 409


def test_otp_single_use_and_failed_proof_limit(service):
    browser, _ = service
    challenge = browser.post("/api/auth/otp/request", headers=BROWSER, json={"identifier": EMAIL}).json()["data"]
    wrong = "000000" if challenge["demo_code"] != "000000" else "000001"
    verify = {"challenge_id": challenge["challenge_id"], "code": wrong}
    for _ in range(5):
        assert browser.post("/api/auth/otp/verify", headers=BROWSER, json=verify).status_code == 401
    verify["code"] = challenge["demo_code"]
    assert browser.post("/api/auth/otp/verify", headers=BROWSER, json=verify).status_code == 401
    challenge = browser.post("/api/auth/otp/request", headers=BROWSER, json={"identifier": EMAIL}).json()["data"]
    verify = {"challenge_id": challenge["challenge_id"], "code": challenge["demo_code"]}
    assert browser.post("/api/auth/otp/verify", headers=BROWSER, json=verify).status_code == 200
    assert browser.post("/api/auth/otp/verify", headers=BROWSER, json=verify).status_code == 401


def test_shared_venue_address_and_account_limits(service):
    browser, _ = service
    for participant in range(12):
        otp(browser, identifier=f"participant{participant}@example.org")
    for _ in range(5):
        assert browser.post("/api/auth/otp/request", headers=BROWSER, json={"identifier": EMAIL}).status_code == 200
    assert browser.post("/api/auth/otp/request", headers=BROWSER, json={"identifier": EMAIL}).status_code == 429


def test_browser_and_backchannel_trust_boundaries(service):
    browser, _ = service
    assert browser.post("/api/auth/otp/request", json={"identifier": EMAIL}).status_code == 403
    assert browser.post("/api/auth/otp/request", headers={"Origin": "https://other.zoj.kr"}, json={"identifier": EMAIL}).status_code == 403
    assert browser.post("/api/services/editor/accounts/by-email", json={"email": EMAIL}, headers=service_auth("contest")).status_code == 401
    assert browser.get("/login?client=unknown").status_code == 400
    for path in ("https://external.example", "//external.example", "/%2Fexternal.example", "/%5cexternal.example", "/%0Aexternal.example"):
        result = browser.get("/api/browser", params={"client": "editor", "next": path})
        assert result.json()["data"]["next"] == ORIGINS["editor"] + "/"
    otp(browser)
    set_handle(browser, "test_identity")
    assert otp(browser, client="editor", path="/problem/9?view=edit").json()["data"]["next"] == ORIGINS["editor"] + "/problem/9?view=edit"
    assert browser.get("/login?next=%2Faccount%3Fsection%3Dpassword", follow_redirects=False).headers["location"] == "/account?section=password"


def test_open_login_resumes_a_shared_browser_session_at_the_safe_destination(service):
    browser, settings = service
    path = "/sso/return?moveTo=%2Fcontests%2F19%3Ftab%3Dproblems%23task"
    params = {"client": "contest", "next": path, "resume": "true"}
    anonymous = browser.get("/api/browser", params=params)
    assert anonymous.json()["data"]["resume_to"] is None
    assert anonymous.headers["cache-control"] == "private, no-store"

    otp(browser, client="editor", path="/projects")
    token = browser.cookies.get(COOKIE)
    enrollment = browser.get("/api/browser", params=params).json()["data"]["resume_to"]
    assert urlsplit(enrollment).path == "/register-id"
    assert parse_qs(urlsplit(enrollment).query) == {"client": ["contest"], "next": [path]}

    set_handle(browser, "cross_tab_user")
    active = browser.get("/api/browser", params=params)
    assert active.json()["data"]["resume_to"] == ORIGINS["contest"] + path
    assert active.headers["cache-control"] == "private, no-store"
    assert "set-cookie" not in active.headers
    assert browser.cookies.get(COOKIE) == token
    assert "resume_to" not in browser.get("/api/browser", params={"client": "contest"}).json()["data"]

    for target in (None, "//elsewhere.example", "/login?moveTo=//elsewhere.example", "/entry/../%6cogin/", "/SIGNUP"):
        home = browser.get("/api/browser", params=params | {"next": target})
        assert home.json()["data"]["resume_to"] == ORIGINS["contest"] + "/"
    assert browser.get("/login", params={"client": "contest", "next": "/login"}, follow_redirects=False).headers["location"] == ORIGINS["contest"] + "/"
    account = browser.get("/api/browser", params={"resume": "true", "next": "/account?section=password#password"})
    assert account.json()["data"]["resume_to"] == "/account?section=password#password"
    assert browser.get("/api/browser", params={"client": "home", "resume": "true"}).json()["data"]["resume_to"] == settings.home_origin + "/"

    with connect(settings.database_path, write=True) as db:
        assert db.execute("SELECT count(*) FROM sessions").fetchone()[0] == 1
        db.execute("UPDATE sessions SET expires_at = ?", (int(time.time()) - 1,))
    assert browser.get("/api/browser", params=params).json()["data"]["resume_to"] is None


def test_profile_avatar_batch_is_private_bounded_and_current(service):
    browser, settings = service
    action = "public-profiles"
    otp(browser)
    uid = set_handle(browser, "test_identity")["account_id"]
    body = {"account_ids": [uid, uid, "missing"]}
    assert browser.post("/api/services/problems/" + action, json=body).status_code == 401
    assert browser.post("/api/services/problems/" + action + "/by-handle", json={"handle": "test_identity"}).status_code == 401
    for ids in ([], ["a"] * 102, ["a" * 129]):
        assert call(browser, "problems", action, {"account_ids": ids}).status_code == 422

    def avatars(client="problems"):
        return call(browser, client, action, body).json()["data"]["profiles"]

    def lookup():
        return call(browser, "problems", action + "/by-handle", {"handle": "test_identity"})

    version = "a" * 64
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET avatar_emoji = ?, avatar_version = ? WHERE account_id = ?",
                   ("🐧", version, uid))
    assert avatars() == {uid: {
        "handle": "test_identity", "avatar_emoji": "🐧",
        "avatar_url": f"{settings.public_origin}/api/public/avatars/{uid}/{version}.webp",
    }}
    assert avatars("contest") == avatars("editor") == avatars()
    assert lookup().json()["data"] == {"account_id": uid, "service_admin": False, **avatars()[uid]}
    header = browser.get("/api/header-session").json()["data"]["account"]
    assert {k: header[k] for k in avatars()[uid]} == avatars()[uid]
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET avatar_version = NULL WHERE account_id = ?", (uid,))
    assert avatars()[uid]["avatar_url"] is None
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET suspended_at = 1 WHERE account_id = ?", (uid,))
    assert avatars() == {}
    assert lookup().status_code == 404


def test_operator_badges_only_expose_current_operators_to_problems(service):
    from zoj_sso import admin_identity

    browser, settings = service
    action = "operator-badges"
    assert browser.post("/api/services/problems/" + action).status_code == 401
    assert call(browser, "contest", action).status_code == 403
    otp(browser)
    assert call(browser, "problems", action).json() == {"data": {"badges": {}}}
    master = set_handle(browser, "test_identity")["account_id"]
    with connect(settings.database_path) as db:
        db.execute("UPDATE accounts SET is_service_master = 1 WHERE account_id = ?", (master,))
    browser.cookies.clear()
    otp(browser, identifier="helper@example.org")
    helper = set_handle(browser, "test_helper")["account_id"]

    def badges():
        return call(browser, "problems", action).json()["data"]

    assert badges() == {"badges": {master: "test_identity"}}
    with connect(settings.database_path) as db:
        admin_identity.set_grants(db, helper, {"problems.judge.view"})
    assert badges() == {"badges": {master: "test_identity", helper: "test_helper"}}
    with connect(settings.database_path) as db:
        db.execute("UPDATE accounts SET suspended_at = 1 WHERE account_id = ?", (helper,))
    assert badges() == {"badges": {master: "test_identity"}}
    with connect(settings.database_path) as db:
        db.execute("UPDATE accounts SET suspended_at = NULL WHERE account_id = ?", (helper,))
        admin_identity.set_grants(db, helper, set())
    assert badges() == {"badges": {master: "test_identity"}}


def test_header_session_reports_only_minimal_registered_account(service):
    browser, settings = service
    response = browser.get("/api/header-session", headers=service_auth("contest"))
    assert response.status_code == 200
    assert response.json() == {"data": {"signed_in": False}}
    assert response.headers["cache-control"] == "no-store"
    assert not response.headers.get("set-cookie")

    otp(browser)
    assert browser.get("/api/header-session").json() == {"data": {"signed_in": False, "handle_required": True}}
    account_id = set_handle(browser, "test_identity")["account_id"]
    response = browser.get("/api/header-session")
    assert response.json() == {"data": {
        "signed_in": True,
        "account": {"account_id": account_id, "handle": "test_identity", "email": EMAIL, "avatar_emoji": None, "avatar_url": None},
        "permissions": [], "can_access_admin": False, "can_manage_operators": False,
    }}
    assert response.headers["cache-control"] == "no-store"
    assert not response.headers.get("set-cookie")
    assert browser.cookies.get(COOKIE) not in response.text

    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET is_service_master = 1 WHERE email = ?", (EMAIL,))
    master = browser.get("/api/header-session").json()["data"]
    assert master["account"] == response.json()["data"]["account"]
    assert master["can_access_admin"] is True
    assert master["can_manage_operators"] is True
    assert "users.view" in master["permissions"]

    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE sessions SET expires_at = ?", (int(time.time()) - 1,))
    assert browser.get("/api/header-session").json() == {"data": {"signed_in": False}}


def test_header_session_recognizes_legacy_sessions_linked_to_editor_and_contest(service):
    browser, settings = service
    route = "/api/header-session"
    otp(browser)
    token = browser.cookies.get(COOKIE)
    payload = {"session_token": token}
    clients = ("editor", "contest")
    assert browser.get(route).json() == {"data": {"signed_in": False, "handle_required": True}}
    for client in clients:
        assert call(browser, client, "session", payload).status_code == 401

    # Existing links may predate the ID enrollment requirement.
    with connect(settings.database_path, write=True) as db:
        row = db.execute("SELECT session_id FROM sessions WHERE token_hash = ?", (digest(token),)).fetchone()
        db.executemany(
            "INSERT INTO client_sessions(session_id, client) VALUES (?, ?)",
            ((row["session_id"], client) for client in clients),
        )
    for client in clients:
        active = call(browser, client, "session", payload)
        assert active.status_code == 200
        assert active.json()["data"]["handle"] is None
    home = browser.get(route, headers={"Origin": settings.home_origin})
    assert home.json() == {"data": {
        "signed_in": True,
        "handle_required": True,
        "account": {"account_id": active.json()["data"]["account_id"], "handle": None, "email": EMAIL, "avatar_emoji": None, "avatar_url": None},
        "permissions": [], "can_access_admin": False, "can_manage_operators": False,
    }}
    assert home.headers["Cache-Control"] == "no-store"
    assert home.headers["Access-Control-Allow-Origin"] == settings.home_origin
    assert browser.get(route).json() == home.json()  # Home's proxy sends no Origin.
    assert call(browser, "problems", "session", payload).status_code == 401
    settings_page = browser.get("/account?client=home", follow_redirects=False)
    assert settings_page.headers["Location"].startswith("/register-id?")

    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE sessions SET expires_at = ? WHERE token_hash = ?", (int(time.time()) - 1, digest(token)))
    assert browser.get(route).json() == {"data": {"signed_in": False}}


def test_avatar_profile_handles_pick_reject_and_reset(service):
    browser, _ = service
    otp(browser)
    set_handle(browser, "test_avatar")
    profile = "/api/account/profile"
    picker = browser.get("/static/avatar-emoji.json").json()
    choices = {emoji for group in picker for emoji, _ in group["choices"]}
    assert len(choices) == sum(len(group["choices"]) for group in picker) >= 320
    assert all(group["label"] and all(name and 0 < len(icon) <= 24 for icon, name in group["choices"]) for group in picker)
    assert {"🦦", "🧑‍💻", "🐳", "🍰", "❤️", "🦖"} <= choices
    for icon in ("🧑‍💻", "🐳", "❤️"):
        assert browser.put(profile, headers=BROWSER, json={"avatar_emoji": icon}).status_code == 200
        assert browser.get("/api/header-session").json()["data"]["account"]["avatar_emoji"] == icon
        display = call(browser, "problems", "public-profiles/by-handle", {"handle": "test_avatar"})
        assert display.json()["data"]["avatar_emoji"] == icon
    update = browser.put(profile, headers=BROWSER, json={"avatar_emoji": "🦦"})
    assert update.status_code == 200
    assert update.json()["data"]["avatar_emoji"] == "🦦"
    for invalid in ("", "hello", "🐶🐱"):
        response = browser.put(profile, headers=BROWSER, json={"avatar_emoji": invalid})
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "invalid_avatar_emoji"
    # Older clients can still update fields without resetting the saved emoji.
    browser.put(profile, headers=BROWSER, json={"display_name": "기존 이름"})
    assert browser.get("/api/account").json()["data"]["avatar_emoji"] == "🦦"
    assert browser.get("/api/header-session").json()["data"]["account"]["avatar_emoji"] == "🦦"
    assert browser.put(profile, headers=BROWSER, json={"avatar_emoji": None}).json()["data"]["avatar_emoji"] is None
    assert browser.get("/api/header-session").json()["data"]["account"]["avatar_emoji"] is None


def test_registration_frame_is_only_allowed_for_configured_service(service):
    browser, settings = service
    path = "/register-id"
    for client, origin in {"home": settings.home_origin, **settings.client_origins}.items():
        response = browser.get(path, params={"client": client, "next": "/projects", "embed": "1"})
        assert response.status_code == 200
        assert "x-frame-options" not in response.headers
        assert f"frame-ancestors {origin};" in response.headers["content-security-policy"]
        assert response.headers["cache-control"] == "no-store"

    for query in ({"embed": "1"}, {"client": "unregistered", "embed": "1"}):
        response = browser.get(path, params=query, follow_redirects=False)
        assert response.status_code == 400
        assert response.headers["x-frame-options"] == "DENY"
        assert "frame-ancestors 'none';" in response.headers["content-security-policy"]

    otp(browser)
    for site_path in ("/login", "/account", path):
        dom = browser.get(site_path, params={"client": "editor"}, follow_redirects=False)
        assert dom.headers["x-frame-options"] == "DENY"
        assert "frame-ancestors 'none';" in dom.headers["content-security-policy"]
    for site_path in ("/login", "/account"):
        dom = browser.get(site_path, params={"client": "editor", "embed": "1"}, follow_redirects=False)
        assert dom.headers["x-frame-options"] == "DENY"
    assert browser.get("/api/account").json()["data"]["handle"] is None


def test_header_session_cors_is_limited_to_trusted_service_origins(service):
    browser, settings = service
    path = "/api/header-session"
    otp(browser)
    set_handle(browser, "test_cors")

    for origin in (settings.home_origin, *settings.client_origins.values()):
        response = browser.get(path, headers={"Origin": origin})
        assert response.status_code == 200
        assert response.json()["data"]["account"]["handle"] == "test_cors"
        assert response.headers["Access-Control-Allow-Origin"] == origin
        assert response.headers["Access-Control-Allow-Credentials"] == "true"
        assert response.headers["Vary"] == "Origin"
        assert browser.get("/api/account", headers={"Origin": origin}).headers.get("Access-Control-Allow-Origin") is None

    for origin in ("null", "https://unregistered.zoj.kr", ORIGINS["editor"] + ".example"):
        response = browser.get(path, headers={"Origin": origin})
        assert response.status_code == 403
        assert "Access-Control-Allow-Origin" not in response.headers
        assert EMAIL not in response.text


def test_header_logout_checks_origin_revokes_shared_session_and_clears_cookie(service):
    browser, settings = service
    otp(browser)
    set_handle(browser, "test_logout")
    token = browser.cookies.get(COOKIE)
    assert call(browser, "contest", "session", {"session_token": token}).status_code == 200
    logout = "/api/header-session/logout"

    for headers in ({}, {"Origin": "https://unregistered.zoj.kr"}, {"Origin": "null"}):
        assert browser.post(logout, headers=headers).status_code == 403
        assert browser.cookies.get(COOKIE) == token
    home = {"Origin": settings.home_origin}
    preflight = browser.options(logout, headers={
        **home, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "Content-Type",
    })
    assert preflight.status_code == 204
    assert preflight.headers["Access-Control-Allow-Origin"] == settings.home_origin
    assert preflight.headers["Access-Control-Allow-Credentials"] == "true"
    assert preflight.headers["Access-Control-Allow-Methods"] == "POST"
    assert browser.options(logout, headers={
        **home, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "Authorization",
    }).status_code == 403

    response = browser.post(logout, headers=home)
    assert response.json() == {"data": {"revoked": True}}
    assert response.headers["Access-Control-Allow-Origin"] == settings.home_origin
    assert response.headers["Access-Control-Allow-Credentials"] == "true"
    assert "Max-Age=0" in response.headers["Set-Cookie"]
    assert "HttpOnly" in response.headers["Set-Cookie"]
    assert browser.get("/api/header-session").json() == {"data": {"signed_in": False}}
    assert call(browser, "contest", "session", {"session_token": token}).status_code == 401


def test_add_profile_columns_preserves_existing_accounts(tmp_path):
    path = tmp_path / "legacy.sqlite3"
    with connect(path, write=True) as db:
        db.execute(
            "CREATE TABLE accounts (account_id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, "
            "display_name TEXT NOT NULL, handle TEXT UNIQUE, password_hash TEXT, "
            "is_service_master INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)"
        )
        db.execute("INSERT INTO accounts VALUES (?, ?, ?, ?, ?, ?, ?)", (
            "legacy-id", EMAIL, "대회 표시 이름", "legacy_user", None, 1, 100,
        ))
    initialize(path)
    with connect(path, write=True) as db:
        assert tuple(db.execute("SELECT avatar_emoji, handle_changed_at FROM accounts").fetchone()) == (None, None)
        db.execute("UPDATE accounts SET avatar_emoji = ?, handle_changed_at = ?", ("🦦", 200))
    initialize(path)
    with connect(path) as db:
        account = db.execute("SELECT * FROM accounts").fetchone()
        assert (account["handle"], account["display_name"], account["is_service_master"], account["avatar_emoji"]) == (
            "legacy_user", "대회 표시 이름", 1, "🦦",
        )
        assert account["handle_changed_at"] == 200


def test_shared_account_keeps_a_validated_service_return(service):
    browser, _ = service
    home = browser.get("/api/browser", params={"client": "home", "next": "/support/?section=account"})
    assert home.json()["data"]["return_to"] == "https://zoj.kr/support/?section=account"
    assert browser.get("/api/browser").json()["data"]["return_to"] == "https://zoj.kr/"
    assert browser.get("/account", params={"client": "home"}).status_code == 200
    for unsafe in ("https://elsewhere.test", "//elsewhere.test", "/%2felsewhere.test"):
        response = browser.get("/api/browser", params={"client": "home", "next": unsafe})
        assert response.json()["data"]["return_to"] == "https://zoj.kr/"

    account = "/account?client=editor&next=%2Fproblem%2F9%3Fview%3Dedit&section=password"
    response = browser.get("/api/browser", params={"next": account}).json()["data"]
    assert response["next"] == account
    assert response["return_to"] == ORIGINS["editor"] + "/problem/9?view=edit"
    response = browser.get("/api/browser", params={"next": "/account?client=unknown&next=//elsewhere.test"})
    assert response.json()["data"]["return_to"] == "https://zoj.kr/"

    otp(browser)
    set_handle(browser, "test_identity")
    assert otp(browser, client="home", path="/support/help/").json()["data"]["next"] == "https://zoj.kr/support/help/"
    token = browser.cookies.get(COOKIE)
    denied = browser.post(
        "/api/services/home/session",
        headers=service_auth("contest"),
        json={"session_token": token},
    )
    assert denied.status_code == 401
    assert browser.get("/login", params={"next": account}, follow_redirects=False).headers["location"] == account


def test_browser_configuration_exposes_presentation_login_for_contest(service):
    browser, settings = service
    settings.client_origins["contest"] = "https://contest-demo.example.org"
    expected = "https://contest-demo.example.org/login?reason=presentation"
    for params in (
        {"client": "contest", "next": "/sso/return?moveTo=%2Fcontests%2F123"},
        {"next": "/account?client=contest&next=%2Fcontests%2F123"},
        {"client": "contest", "next": "//elsewhere.test"},
    ):
        result = browser.get("/api/browser", params=params).json()["data"]
        assert result["presentation_login_url"] == expected

    settings.home_origin = settings.client_origins["editor"] = settings.client_origins["contest"]
    for params in ({}, {"client": "home"}, {"client": "editor"}, {"client": "problems"},
                   {"client": "admin"}, {"next": "/account?client=editor"}):
        result = browser.get("/api/browser", params=params).json()["data"]
        assert "presentation_login_url" not in result


def test_existing_passkeys_have_legacy_user_binding_and_one_use_challenges(service):
    browser, _ = service
    otp(browser)
    set_handle(browser, "test_passkey")
    registration = browser.post("/api/account/passkeys/options", headers=BROWSER)
    assert registration.status_code == 200, registration.text
    data = registration.json()["data"]
    assert data["options"]["rp"]["id"] == "zoj.kr"
    assert data["options"]["user"]["displayName"] == "test_passkey"
    assert data["options"]["authenticatorSelection"]["userVerification"] == "required"
    assert data["options"]["authenticatorSelection"]["residentKey"] == "required"
    malformed = {"challenge_id": data["challenge_id"], "credential": {}}
    assert browser.post("/api/account/passkeys", headers=BROWSER, json=malformed).status_code == 400
    assert browser.post("/api/account/passkeys", headers=BROWSER, json=malformed).status_code == 400
    auth = browser.post("/api/auth/passkey/options", headers=BROWSER, json={"identifier": EMAIL})
    assert auth.status_code == 200
    assert auth.json()["data"]["options"]["rpId"] == "zoj.kr"
    assert auth.json()["data"]["options"]["userVerification"] == "required"


def test_passkey_rename_checks_ownership_and_recent_login(service):
    browser, settings = service
    otp(browser)
    account = set_handle(browser, "passkey_owner")
    now = int(time.time())
    with connect(settings.database_path, write=True) as db:
        db.execute(
            "INSERT INTO passkeys(credential_id,account_id,public_key,sign_count,name,created_at,last_used_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            ("owned-key", account["account_id"], "public-key", 3, "기존 기기", now, now),
        )
    path = "/api/account/passkeys/owned-key"
    assert browser.patch(path, json={"name": "노트북"}).status_code == 403
    assert browser.patch(path, headers=BROWSER, json={"name": "  "}).status_code == 422
    assert browser.patch(path, headers=BROWSER, json={"name": "장치\n이름"}).status_code == 422
    assert browser.patch(path, headers=BROWSER, json={"name": "a" * 81}).status_code == 422
    changed = browser.patch(path, headers=BROWSER, json={"name": "  노트북  "})
    assert changed.status_code == 200
    assert changed.json()["data"]["items"] == [{"id": "owned-key", "name": "노트북", "last_used_at": now}]

    otp(browser, identifier="another.passkey@example.org")
    set_handle(browser, "other_account")
    hidden = browser.patch(path, headers=BROWSER, json={"name": "다른 계정"})
    missing = browser.patch("/api/account/passkeys/missing", headers=BROWSER, json={"name": "다른 계정"})
    assert hidden.status_code == missing.status_code == 404
    assert hidden.json() == missing.json()

    otp(browser)
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE sessions SET auth_at = ? WHERE account_id = ?", (now - 301, account["account_id"]))
    stale = browser.patch(path, headers=BROWSER, json={"name": "오래된 로그인"})
    assert stale.status_code == 403
    assert stale.json()["error"]["code"] == "recent_login_required"
    with connect(settings.database_path) as db:
        result = db.execute("SELECT name, public_key, sign_count FROM passkeys").fetchone()
        assert tuple(result) == ("노트북", "public-key", 3)


def test_production_rejects_demo_mode():
    with pytest.raises(ValueError, match="Demo OTP"):
        Settings(env="production", allow_demo_otp=True)


def test_production_cookie_is_scoped_and_secure(tmp_path):
    settings = Settings(
        database_path=tmp_path / "identity.sqlite3",
        env="production",
        public_origin=ORIGIN,
        client_origins=ORIGINS,
        client_secrets=SECRETS,
        cookie_domain=".zoj.kr",
        signing_key="production-separate-cookie-key-for-testing-2026",
    )
    with TestClient(create_app(settings), base_url=ORIGIN) as browser:
        from fastapi import Response
        from zoj_sso.main import set_auth_cookie
        response = Response()
        set_auth_cookie(response, settings, "sample")
        cookie = response.headers["set-cookie"]
        assert "Domain=.zoj.kr" in cookie
        assert "Secure" in cookie
        assert "HttpOnly" in cookie
        assert "SameSite=lax" in cookie
        assert browser.get("/health").status_code == 200


def test_login_modal_reuses_form_and_only_configured_parent(service):
    browser, settings = service
    sdk = "/static/zoj-shared/v14/zoj-login-modal.js"
    for client, origin in {"home": settings.home_origin, **settings.client_origins}.items():
        assert browser.get(sdk, headers={"Origin": origin}).headers["access-control-allow-origin"] == origin
        for path in ("/login", "/signup"):
            normal = browser.get(path, params={"client": client})
            assert normal.headers["x-frame-options"] == "DENY"
            frame = browser.get(path + "/modal", params={"client": client, "next": "/problems/938"})
            assert frame.status_code == 200
            assert "x-frame-options" not in frame.headers
            assert f"frame-ancestors {origin};" in frame.headers["content-security-policy"]
            assert frame.text == normal.text.replace(
                '<body id="top">', f'<body id="top" class="login-modal" data-parent="{origin}">',
            )
            assert frame.headers["cache-control"] == "no-store"
    assert "access-control-allow-origin" not in browser.get(sdk, headers={"Origin": "https://example.org"}).headers
    for query in ("", "client=other", "client=editor&client=admin", "client=editor&next=/&next=/help"):
        result = browser.get("/login/modal?" + query)
        assert result.status_code == 400
        assert result.headers["x-frame-options"] == "DENY"


def test_modal_resumes_outside_frame_preserving_problem(service):
    browser, _ = service
    params = {"client": "problems", "next": "/problems/938?view=statement#input", "resume": "true"}
    otp(browser)
    # The host must handle enrollment before entering the requested problem.
    assert browser.get("/login/modal", params=params, follow_redirects=False).status_code == 200
    resume = browser.get("/api/browser", params=params).json()["data"]["resume_to"]
    assert urlsplit(resume).path == "/register-id"
    assert parse_qs(urlsplit(resume).query)["next"] == [params["next"]]
    set_handle(browser, "modal_user")
    assert browser.get("/api/browser", params=params).json()["data"]["resume_to"] == ORIGINS["problems"] + params["next"]
    params["next"] = "//example.org/"
    assert browser.get("/api/browser", params=params).json()["data"]["resume_to"] == ORIGINS["problems"] + "/"


def test_shared_inbox_is_scoped_signed_and_paginated(service, monkeypatch):
    from zoj_sso.inbox_protocol import InboxRequest
    browser, settings = service
    origin = {"Origin": ORIGINS["editor"]}
    assert browser.get("/api/inbox", headers=origin).json()["data"] == {"signed_in": False}
    assert browser.get("/api/account/practice").status_code == 401
    otp(browser)
    account_id = set_handle(browser, "tester")["account_id"]
    calls = []

    async def send(self, request, **kwargs):
        source = request.url.host.split(".")[0]
        assert request.url.path == ("/problems-api/services/inbox" if source == "problems" else "/api/internal/inbox")
        assert "cookie" not in request.headers and "authorization" not in request.headers
        assert kwargs.get("follow_redirects") is False
        req = InboxRequest.model_validate_json(request.content)
        assert req.authenticated(source, settings.client_secrets[source], request.headers)
        assert req.account_id == account_id
        assert req.email == (EMAIL if source == "contest" else "")
        if source == "editor":
            assert request.headers["X-Editor-Request"] == "1"
        calls.append((source, req.action))
        if req.action == "stats":
            data = {"rating": {"score": 123}}
        elif req.action != "list":
            data = {"updated_count": 1}
        else:
            score = ["editor", "contest", "problems"].index(source)
            items = [{"id": str(i), "created_at": 400 - 3 * i + score, "title": "결과", "body": "내용",
                      "href": "//bad.test" if i == 0 else "/detail", "type": "submission",
                      "read": False, "dismissed": False} for i in range(req.offset, 10)]
            data = {"total_count": 10, "unread_count": 10, "items": items}
        return httpx.Response(200, json=data, request=request)

    monkeypatch.setattr(httpx.AsyncClient, "send", send)
    assert browser.get("/api/inbox", headers={"Origin": "https://untrusted.test"}).status_code == 403
    assert not calls
    result = browser.get("/api/inbox", headers=origin)
    assert result.headers["access-control-allow-credentials"] == "true"
    assert result.headers["access-control-allow-origin"] == ORIGINS["editor"]
    assert result.headers["cache-control"] == "no-store"
    page = result.json()["data"]
    assert page["unread_count"] == 30 and len(page["items"]) == 20 and page["unavailable"] == []
    assert page["items"][0]["href"] == ORIGINS["problems"] + "/"
    next_page = browser.get("/api/inbox", params=page["next"], headers=origin).json()["data"]
    assert next_page["next"] is None
    assert [x["created_at"] for x in page["items"] + next_page["items"]] == list(range(402, 372, -1))
    assert browser.get("/api/account/practice").json()["data"]["rating"]["score"] == 123
    assert calls[-1] == ("problems", "stats")
    preflight = {**origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type"}
    assert browser.options("/api/inbox", headers=preflight).status_code == 204
    calls.clear()
    action = {"account_id": account_id, "action": "read", "source": "editor", "notification_id": "2"}
    assert browser.post("/api/inbox", json=action).status_code == 403
    assert browser.post("/api/inbox", json={**action, "account_id": "x"}, headers=origin).json()["data"] == {"signed_in": False}
    assert browser.post("/api/inbox", json={**action, "source": "https://bad.test"}, headers=origin).status_code == 422
    assert browser.post("/api/inbox", json={**action, "action": "read-all"}, headers=origin).status_code == 422
    assert not calls
    assert browser.post("/api/inbox", json=action, headers=origin).json()["data"]["ok"]
    assert calls == [("editor", "read")]


def test_inbox_returns_available_sources_on_timeout_or_invalid_response(service, monkeypatch):
    browser, _ = service
    otp(browser)
    set_handle(browser, "tester")

    async def send(self, request, **kwargs):
        if request.url.host == "editor.zoj.kr":
            raise httpx.ReadTimeout("timeout")
        if request.url.host == "problems.zoj.kr":
            return httpx.Response(200, content=b"bad data", request=request)
        return httpx.Response(200, json={"items": [], "unread_count": 0, "total_count": 0}, request=request)

    monkeypatch.setattr(httpx.AsyncClient, "send", send)
    data = browser.get("/api/inbox").json()["data"]
    assert data["unavailable"] == ["problems", "editor"]
    assert data["unread"] == {"contest": 0}
    assert browser.get("/api/account/practice").status_code == 503


@pytest.mark.parametrize("origin", [ORIGIN, ADMIN_ORIGIN, "https://zoj.kr", *ORIGINS.values()])
def test_shared_inbox_assets_and_preflight(service, origin):
    browser, _ = service
    headers = {"Origin": origin}
    for extension in ("css", "js"):
        result = browser.get("/static/zoj-shared/v16/zoj-inbox." + extension, headers=headers)
        assert result.status_code == 200
        assert result.headers["Access-Control-Allow-Origin"] == origin
    assert browser.options("/api/inbox", headers={
        **headers, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type"
    }).status_code == 204
    assert browser.get("/api/account/practice", headers={"Origin": "https://untrusted.test"}).status_code == 403

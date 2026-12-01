import re
import time
from contextlib import ExitStack
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from zoj_sso import login_security, passkeys
from zoj_sso.main import COOKIE, create_app
from zoj_sso.settings import Settings
from zoj_sso.store import connect, digest


ORIGIN = "https://sso.zoj.kr"
SERVICES = ("contest", "editor", "problems")
EMAIL = "account@example.org"
PASSWORD = "Password1!"
CREDS = {"identifier": EMAIL, "password": PASSWORD, "client": "editor", "next": "/workspace"}
FIRST_IP = "192.0.2.18"
SECOND_IP = "203.0.113.21"
FIRST_UA = "Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0.0.0 Safari/537.36"
SECOND_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:130.0) Firefox/130.0"


@pytest.fixture
def login_system(tmp_path):
    settings = Settings(
        _env_file=None,
        env="production",
        database_path=tmp_path / "identity.sqlite3",
        public_origin=ORIGIN,
        client_origins={service: f"https://{service}.zoj.kr" for service in SERVICES},
        client_secrets={service: f"test-service-secret-only-for-{service}" * 2 for service in SERVICES},
        signing_key="independent-test-signing-key" * 2,
        cookie_domain=".zoj.kr",
        passkey_rp_id="zoj.kr",
        smtp_host="unreachable-mailer.invalid",
        smtp_from_email="no-reply@example.org",
    )
    app = create_app(settings)
    with ExitStack() as entry:
        def browser(ip=FIRST_IP, ua=FIRST_UA):
            return entry.enter_context(TestClient(app, base_url=ORIGIN, client=(ip, 50100), headers={
                "Origin": ORIGIN, "User-Agent": ua,
            }))

        yield browser, settings


def outbox(settings):
    with connect(settings.database_path) as db:
        return db.execute("SELECT * FROM mail_deliveries ORDER BY rowid").fetchall()


def queued_otp(browser, settings, path="/api/auth/otp/request", *, payload=None):
    if path == "/api/auth/otp/request" and payload is None:
        payload = {"identifier": EMAIL, "client": "editor", "next": "/workspace"}
    response = browser.post(path, json=payload)
    assert response.status_code == 200, response.text
    challenge = response.json()["data"]
    assert "demo_code" not in challenge
    row = outbox(settings)[-1]
    code = re.search(r"(?<![0-9])([0-9]{6})(?![0-9])", row["body_text"]).group(1)
    assert row["sender"] == "sso" and row["status"] == "queued" and row["priority"] > 0
    assert row["recipient"] == EMAIL
    assert 'src="cid:zoj-wordmark"' in row["body_html"]
    assert f">{code}</p>" in row["body_html"]
    return {"challenge_id": challenge["challenge_id"], "code": code}


def enrolled_browser(browser, settings):
    proof = queued_otp(browser, settings)
    response = browser.post("/api/auth/otp/verify", json=proof)
    assert response.status_code == 200, response.text
    assert "HttpOnly" in next(value for value in response.headers.get_list("set-cookie") if value.startswith(COOKIE + "="))
    assert browser.put("/api/account/profile", json={"handle": "known_tester"}).status_code == 200
    assert browser.put("/api/account/onboarding/password", json={"password": PASSWORD}).status_code == 200
    return browser


def service_call(browser, settings, service, path, body=None):
    secret = settings.client_secrets[service].get_secret_value()
    return browser.post(f"/api/services/{service}/{path}", json=body, headers={"Authorization": "Bearer " + secret})


def notice_rows(settings):
    return [row for row in outbox(settings) if "새로운 환경에서 로그인했습니다" in row["subject"]]


def test_password_requires_trusted_browser_and_peer_ip_then_otp_sends_one_notice(login_system):
    create_browser, settings = login_system
    known = enrolled_browser(create_browser(), settings)
    device_cookie = login_security.device_cookie_name(settings)
    assert known.cookies.get(device_cookie)
    assert not notice_rows(settings), "First account registration should not send a new-environment login alert"
    assert known.post("/api/auth/password", json=CREDS).status_code == 200

    unfamiliar = create_browser()
    blocked = unfamiliar.post("/api/auth/password", json=CREDS)
    assert blocked.status_code == 403
    assert blocked.json()["error"]["code"] == "additional_verification_required"
    assert unfamiliar.get("/api/account").status_code == 401

    moved = create_browser(SECOND_IP, SECOND_UA)
    moved.cookies.update(known.cookies)
    blocked = moved.post("/api/auth/password", json=CREDS, headers={"X-Forwarded-For": FIRST_IP})
    assert blocked.status_code == 403 and blocked.json()["error"]["code"] == "additional_verification_required"
    assert not notice_rows(settings)
    proof = queued_otp(moved, settings)
    assert moved.post("/api/auth/otp/verify", json=proof).status_code == 200
    [notice] = notice_rows(settings)
    assert notice["recipient"] == EMAIL and notice["status"] == "queued"
    assert "Firefox · Windows" in notice["body_html"] and "KST" in notice["body_html"]
    assert FIRST_IP not in notice["body_html"] and SECOND_IP not in notice["body_html"]
    assert 'href="https://sso.zoj.kr/account"' in notice["body_html"]
    assert moved.post("/api/auth/otp/verify", json=proof).status_code == 401
    assert moved.post("/api/auth/password", json=CREDS, headers={"User-Agent": FIRST_UA}).status_code == 200
    assert len(notice_rows(settings)) == 1

    queued_otp(moved, settings, path="/api/account/password/request")
    assert "비밀번호 변경 인증번호" in outbox(settings)[-1]["subject"]


def test_session_transfer_is_explicit_bound_one_time_and_revokes_all_service_tokens(login_system):
    create_browser, settings = login_system
    old = enrolled_browser(create_browser(), settings)
    token = old.cookies.get(COOKIE)
    service_tokens = {}
    for service in SERVICES:
        access = service_call(old, settings, service, "session", {"session_token": token, "issue_access_token": True})
        assert access.status_code == 200, access.text
        service_tokens[service] = access.json()["data"]["access_token"]

    replacement = create_browser(SECOND_IP, SECOND_UA)
    otp = queued_otp(replacement, settings)
    conflict = replacement.post("/api/auth/otp/verify", json=otp)
    assert conflict.status_code == 409 and conflict.json()["error"]["code"] == "session_conflict", conflict.text
    details = conflict.json()["error"]["details"]
    confirmation = {"transfer_id": details["transfer_id"]}
    assert details["active_session_count"] == 1
    assert details["sessions"][0]["environment"] == "Chrome · Linux"
    assert token not in conflict.text and FIRST_IP not in conflict.text
    assert not replacement.cookies.get(COOKIE)
    assert old.get("/api/account").status_code == 200
    assert replacement.get("/api/account").status_code == 401
    assert replacement.post("/api/auth/otp/verify", json=otp).status_code == 401
    assert not notice_rows(settings)

    endpoint = "/api/auth/session/replace"
    other_device = create_browser(SECOND_IP)
    assert other_device.post(endpoint, json=confirmation).status_code == 401
    moved = create_browser(FIRST_IP, SECOND_UA)
    moved.cookies.update(replacement.cookies)
    for service, scoped in service_tokens.items():
        assert service_call(old, settings, service, "access-token/introspect", {"access_token": scoped}).status_code == 200

    confirmed = moved.post(endpoint, json=confirmation)
    assert confirmed.status_code == 200 and confirmed.json()["data"]["next"] == "https://editor.zoj.kr/workspace"
    assert moved.get("/api/account").status_code == 200
    assert old.get("/api/account").status_code == 401
    assert moved.post(endpoint, json=confirmation).status_code == 401
    assert len(notice_rows(settings)) == 1
    for service, scoped in service_tokens.items():
        assert service_call(old, settings, service, "access-token/introspect", {"access_token": scoped}).status_code == 401
        assert service_call(old, settings, service, "session", {"session_token": token}).status_code == 401
        assert service_call(moved, settings, service, "session", {
            "session_token": moved.cookies.get(COOKIE),
        }).status_code == 200


def test_password_only_transfer_still_requires_verification_after_network_change(login_system):
    create_browser, settings = login_system
    old = enrolled_browser(create_browser(), settings)
    second_tab = create_browser()
    second_tab.cookies.update(old.cookies)
    second_tab.cookies.delete(COOKIE)
    conflict = second_tab.post("/api/auth/password", json=CREDS)
    assert conflict.status_code == 409, conflict.text
    confirmation = {"transfer_id": conflict.json()["error"]["details"]["transfer_id"]}
    endpoint = "/api/auth/session/replace"

    moved = create_browser(SECOND_IP)
    moved.cookies.update(second_tab.cookies)
    blocked = moved.post(endpoint, json=confirmation, headers={"X-Forwarded-For": FIRST_IP})
    assert blocked.status_code == 403
    assert blocked.json()["error"]["code"] == "additional_verification_required"
    assert moved.get("/api/account").status_code == 401
    assert old.get("/api/account").status_code == 200
    assert not notice_rows(settings)

    assert second_tab.post(endpoint, json=confirmation).status_code == 200
    assert second_tab.get("/api/account").status_code == 200
    assert old.get("/api/account").status_code == 401


def test_expired_and_replaced_session_proofs_leave_current_session_intact(login_system):
    create_browser, settings = login_system
    old = enrolled_browser(create_browser(), settings)
    replacement = create_browser(SECOND_IP, SECOND_UA)
    endpoint = "/api/auth/session/replace"

    expired = replacement.post("/api/auth/otp/verify", json=queued_otp(replacement, settings))
    assert expired.status_code == 409
    expired_id = expired.json()["error"]["details"]["transfer_id"]
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE login_transfers SET expires_at = ? WHERE transfer_hash = ?", (int(time.time()) - 1, digest(expired_id)))
    assert replacement.post(endpoint, json={"transfer_id": expired_id}).status_code == 401
    assert old.get("/api/account").status_code == 200

    stale = replacement.post("/api/auth/otp/verify", json=queued_otp(replacement, settings))
    assert stale.status_code == 409
    stale_id = stale.json()["error"]["details"]["transfer_id"]
    assert old.post("/api/auth/password", json=CREDS).status_code == 200
    assert replacement.post(endpoint, json={"transfer_id": stale_id}).status_code == 401
    assert old.get("/api/account").status_code == 200
    assert not notice_rows(settings)


def test_passkey_proof_is_scoped_to_requested_account_and_can_confirm_an_unknown_environment(login_system, monkeypatch):
    create_browser, settings = login_system
    old = enrolled_browser(create_browser(), settings)
    credential_id = "b3duZXI"
    other_id = "b3RoZXI"
    now = int(time.time())
    with connect(settings.database_path, write=True) as db:
        account_id = db.execute("SELECT account_id FROM accounts WHERE email = ?", (EMAIL,)).fetchone()[0]
        db.execute("INSERT INTO accounts(account_id,email,display_name,created_at) VALUES ('other','other@example.org','other',?)", (now,))
        db.executemany(
            "INSERT INTO passkeys(credential_id,account_id,public_key,name,created_at) VALUES (?, ?, 'a2V5', 'key', ?)",
            [(credential_id, account_id, now), (other_id, "other", now)],
        )

    candidate = create_browser(SECOND_IP, SECOND_UA)
    options_url = "/api/auth/passkey/options"
    verify_url = "/api/auth/passkey/verify"
    payload = {"identifier": EMAIL, "client": "problems", "next": "/practice"}
    options = candidate.post(options_url, json=payload)
    assert options.status_code == 200
    challenge = options.json()["data"]
    assert [key["id"] for key in challenge["options"]["allowCredentials"]] == [credential_id]
    assert challenge["options"]["userVerification"] == "required"
    fallback = candidate.post(options_url, json={**payload, "identifier": "nobody@example.org"})
    assert fallback.status_code == 200
    assert len(fallback.json()["data"]["options"]["allowCredentials"]) == 1

    def verify(credential, request_challenge, key, *, rp_id, origin):
        assert credential["id"] == key["credential_id"] == credential_id
        assert request_challenge["account_id"] == account_id
        assert rp_id == "zoj.kr" and origin == ORIGIN
        return SimpleNamespace(new_sign_count=1, credential_backed_up=False)

    monkeypatch.setattr(passkeys, "verify_assertion", verify)
    request = {"challenge_id": challenge["challenge_id"], "credential": {"id": other_id}}
    assert candidate.post(verify_url, json=request).status_code == 400
    assert candidate.post(verify_url, json={**request, "credential": {"id": credential_id}}).status_code == 400
    fresh = candidate.post(options_url, json=payload).json()["data"]
    result = candidate.post(verify_url, json={"challenge_id": fresh["challenge_id"], "credential": {"id": credential_id}})
    assert result.status_code == 409 and result.json()["error"]["code"] == "session_conflict"
    assert old.get("/api/account").status_code == 200
    assert not notice_rows(settings)
    confirmation = {"transfer_id": result.json()["error"]["details"]["transfer_id"]}
    moved = create_browser(FIRST_IP, SECOND_UA)
    moved.cookies.update(candidate.cookies)
    done = moved.post("/api/auth/session/replace", json=confirmation)
    assert done.status_code == 200 and done.json()["data"]["next"] == "https://problems.zoj.kr/practice"
    assert moved.get("/api/account").status_code == 200
    assert old.get("/api/account").status_code == 401
    assert len(notice_rows(settings)) == 1

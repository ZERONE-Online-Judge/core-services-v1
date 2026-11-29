import hashlib
import time
from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi.testclient import TestClient

from zoj_sso.credentials import hash_password
from zoj_sso.main import COOKIE, create_app
from zoj_sso.settings import Settings
from zoj_sso.store import connect, digest, initialize

ORIGIN = "https://sso.zoj.kr"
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
        client_origins=ORIGINS,
        client_secrets=SECRETS,
        allow_demo_otp=True,
        passkey_rp_id="zoj.kr",
    )
    with TestClient(create_app(settings), base_url=ORIGIN) as client:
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


def test_profile_handle_remains_global_and_immutable(service):
    browser, _ = service
    otp(browser)
    token = browser.cookies.get(COOKIE)
    changed = call(browser, "editor", "profile", {
        "session_token": token, "handle": "Shared_User", "display_name": "공통 이름",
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
    assert browser.post("/api/auth/password", headers=BROWSER, json={"identifier": EMAIL, "password": "Changed2!"}).status_code == 200


def test_existing_password_account_without_handle_resumes_login(service):
    browser, settings = service
    with connect(settings.database_path, write=True) as db:
        db.execute(
            "INSERT INTO accounts(account_id,email,display_name,password_hash,created_at) VALUES (?,?,?,?,?)",
            ("legacy-id", EMAIL, "기존 사용자", hash_password(PASSWORD), int(time.time())),
        )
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


def test_header_session_reports_only_minimal_registered_account(service):
    browser, settings = service
    response = browser.get("/api/header-session", headers=service_auth("contest"))
    assert response.status_code == 200
    assert response.json() == {"data": {"signed_in": False}}
    assert response.headers["cache-control"] == "no-store"
    assert not response.headers.get("set-cookie")

    otp(browser)
    assert browser.get("/api/header-session").json() == {"data": {"signed_in": False}}
    set_handle(browser, "test_identity")
    response = browser.get("/api/header-session")
    assert response.json() == {"data": {
        "signed_in": True,
        "account": {"handle": "test_identity", "email": EMAIL, "avatar_emoji": None},
    }}
    assert response.headers["cache-control"] == "no-store"
    assert not response.headers.get("set-cookie")
    assert browser.cookies.get(COOKIE) not in response.text

    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE sessions SET expires_at = ?", (int(time.time()) - 1,))
    assert browser.get("/api/header-session").json() == {"data": {"signed_in": False}}


def test_avatar_profile_handles_pick_reject_and_reset(service):
    browser, _ = service
    otp(browser)
    set_handle(browser, "test_avatar")
    profile = "/api/account/profile"
    picker = browser.get("/static/avatar-emoji.json").json()
    choices = {emoji for group in picker for emoji, _ in group["choices"]}
    assert len(choices) == 80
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


def test_header_session_cors_is_limited_to_trusted_service_origins(service):
    browser, settings = service
    path = "/api/header-session"
    otp(browser)
    set_handle(browser, "test_cors")

    for origin in (settings.home_origin, ORIGINS["contest"], ORIGINS["editor"]):
        response = browser.get(path, headers={"Origin": origin})
        assert response.status_code == 200
        assert response.json()["data"]["account"]["handle"] == "test_cors"
        assert response.headers["Access-Control-Allow-Origin"] == origin
        assert response.headers["Access-Control-Allow-Credentials"] == "true"
        assert response.headers["Vary"] == "Origin"
        assert browser.get("/api/account", headers={"Origin": origin}).headers.get("Access-Control-Allow-Origin") is None

    for origin in ("null", ORIGINS["problems"], "https://unregistered.zoj.kr", ORIGINS["editor"] + ".example"):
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

    for headers in ({}, {"Origin": ORIGINS["problems"]}, {"Origin": "null"}):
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


def test_add_avatar_column_preserves_existing_accounts(tmp_path):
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
        assert db.execute("SELECT avatar_emoji FROM accounts").fetchone()[0] is None
        db.execute("UPDATE accounts SET avatar_emoji = ?", ("🦦",))
    initialize(path)
    with connect(path) as db:
        account = db.execute("SELECT * FROM accounts").fetchone()
        assert (account["handle"], account["display_name"], account["is_service_master"], account["avatar_emoji"]) == (
            "legacy_user", "대회 표시 이름", 1, "🦦",
        )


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

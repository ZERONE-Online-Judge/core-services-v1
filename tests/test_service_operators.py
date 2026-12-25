from time import time

import pytest
from fastapi.testclient import TestClient

from zoj_sso import contact, mail
from zoj_sso.main import COOKIE, create_app
from zoj_sso.settings import Settings
from zoj_sso.store import connect


ORIGIN = "https://sso.zoj.kr"
CONTEST = "https://contest.zoj.kr"
ADMIN = "/api/internal/admin/"
ADMIN_KEY = "admin-identity" * 3
JUDGE_KEY = "admin-judge" * 3
SERVICE_KEYS = {name: f"key-{name}" * 5 for name in ("contest", "editor", "problems")}
MASTER = "zoj.service@gmail.com"
USER = "selected-user@example.org"
REASON = "대회 운영 규정 확인 중입니다.\n문의는 ZOJ 고객지원으로 보내 주세요."


@pytest.fixture
def system(tmp_path):
    settings = Settings(
        _env_file=None, database_path=tmp_path / "operators.sqlite3", public_origin=ORIGIN,
        client_origins={"contest": CONTEST, "editor": "https://editor.zoj.kr", "problems": "https://problems.zoj.kr",
                        "admin": "https://admin.zoj.kr"},
        client_secrets=SERVICE_KEYS, admin_client_secret=ADMIN_KEY, judge_admin_secret=JUDGE_KEY, allow_demo_otp=True,
    )
    with TestClient(create_app(settings), base_url=ORIGIN) as browser:
        yield browser, settings


def otp(browser, email):
    request = browser.post("/api/auth/otp/request", headers={"Origin": ORIGIN}, json={"identifier": email})
    assert request.status_code == 200, request.text
    value = request.json()["data"]
    return {"challenge_id": value["challenge_id"], "code": value["demo_code"]}


def login(browser, proof):
    return browser.post("/api/auth/otp/verify", headers={"Origin": ORIGIN}, json=proof)


def create_user(browser, email, handle):
    browser.cookies.clear()
    assert login(browser, otp(browser, email)).status_code == 200
    response = browser.put("/api/account/profile", json={"handle": handle}, headers={"Origin": ORIGIN})
    assert response.status_code == 200, response.text
    return response.json()["data"]["account_id"], browser.cookies.get(COOKIE)


def master(browser, settings, *, email=MASTER, handle="canonical_master"):
    account_id, token = create_user(browser, email, handle)
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET is_service_master = 1 WHERE account_id = ?", (account_id,))
    return account_id, token


def admin(browser, path, token, *, key=ADMIN_KEY, **data):
    return browser.post(ADMIN + path, json={"session_token": token, **data}, headers={"Authorization": "Bearer " + key})


def service(browser, name, path, **data):
    return browser.post(f"/api/services/{name}/{path}", json=data,
                        headers={"Authorization": "Bearer " + SERVICE_KEYS[name]})


def assert_suspended(response):
    assert response.status_code == 401
    assert response.json()["error"] == {
        "code": "account_suspended", "message": "계정이 정지되었습니다.", "details": {"reason": REASON},
    }


def test_service_operator_badge_follows_live_grants_without_promoting_master(system):
    browser, settings = system
    owner, owner_token = master(browser, settings)
    legacy, _ = master(browser, settings, email="legacy@example.org", handle="legacy_badge")
    regular, _ = create_user(browser, USER, "regular_badge")
    delegated, delegated_token = create_user(browser, "operator@example.org", "delegate_badge")

    def profile(token):
        response = browser.get("/api/account", headers={"Cookie": f"{COOKIE}={token}"})
        assert response.status_code == 200
        return response.json()["data"]

    def assert_projections(expected):
        own = profile(delegated_token)
        assert own["can_access_admin"] is expected and not own["is_service_master"]
        for route in ("users", "users/lookup"):
            users = admin(browser, route, owner_token, search="delegate_badge").json()["data"]["items"]
            assert users[0]["can_access_admin"] is expected
            assert not users[0]["is_service_master"]
        detail = admin(browser, f"users/{delegated}", owner_token).json()["data"]
        assert detail["can_access_admin"] is expected and not detail["is_service_master"]
        actors = admin(browser, "judge-actors", owner_token, account_ids=[delegated], emails=[]).json()["data"]
        assert actors["by_id"][delegated]["can_access_admin"] is expected
        identity = service(browser, "contest", "accounts/by-handle", handle="delegate_badge").json()["data"]
        assert identity["can_access_admin"] is expected and not identity["is_service_master"]

    assert profile(owner_token)["can_access_admin"] is True
    assert_projections(False)
    configured = admin(browser, f"operators/{delegated}/set", owner_token, permissions=["users.update"])
    assert configured.json()["data"]["can_access_admin"] is True
    assert_projections(True)
    operators = admin(browser, "operators", owner_token).json()["data"]["items"]
    assert operators[0]["can_access_admin"] is True
    changed = admin(browser, f"users/{regular}/update", delegated_token, display_name="Updated", confirm=True)
    assert changed.status_code == 200
    audit = admin(browser, "identity-audit", owner_token).json()["data"]["items"]
    assert any(row["actor_account_id"] == delegated and row["actor_can_access_admin"] for row in audit)
    assert all("actor_is_service_master" not in row and "actor_suspended_at" not in row for row in audit)
    legacy_profile = admin(browser, f"users/{legacy}", owner_token).json()["data"]
    assert not legacy_profile["can_access_admin"] and not legacy_profile["is_service_master"]
    assert admin(browser, f"operators/{delegated}/remove", owner_token).status_code == 200
    assert_projections(False)
    audit = admin(browser, "identity-audit", owner_token).json()["data"]["items"]
    assert all(not row["actor_can_access_admin"] for row in audit if row["actor_account_id"] == delegated)


def test_delegate_grants_are_live_independent_and_only_canonical_master_manages_them(system):
    browser, settings = system
    owner, owner_token = master(browser, settings)
    legacy, legacy_token = master(browser, settings, email="legacy-master@example.org", handle="legacy_master")
    user, _ = create_user(browser, USER, "selected_user")
    delegated, delegated_token = create_user(browser, "operator@example.org", "delegate_op")
    set_path = f"operators/{delegated}/set"

    assert admin(browser, "session", delegated_token).status_code == 403
    assert admin(browser, "session", legacy_token).status_code == 403
    legacy_session = service(browser, "contest", "session", session_token=legacy_token).json()["data"]
    assert not legacy_session["is_service_master"] and legacy_session["permissions"] == []
    assert admin(browser, set_path, legacy_token, permissions=["users.view"]).status_code == 403
    assert admin(browser, set_path, delegated_token, permissions=["users.view"]).status_code == 403
    assert admin(browser, set_path, owner_token, permissions=["admin.*"]).status_code == 422
    assert admin(browser, f"operators/{owner}/set", owner_token, permissions=["users.view"]).status_code == 403
    assert admin(browser, f"users/{owner}/update", owner_token, display_name="New", confirm=True).status_code == 403
    assert admin(browser, f"operators/{legacy}/set", owner_token, permissions=["users.view"]).status_code == 200
    assert admin(browser, "session", legacy_token).json()["data"]["permissions"] == ["users.view"]

    assert admin(browser, set_path, owner_token, permissions=["users.update", "mail.logs.view"]).status_code == 200
    assert {item["account_id"] for item in admin(browser, "operators", owner_token).json()["data"]["items"]} == {legacy, delegated}
    access = admin(browser, "session", delegated_token).json()["data"]
    assert access["permissions"] == ["mail.logs.view", "users.update"]
    assert access["can_access_admin"] and not access["can_manage_operators"] and not access["is_service_master"]
    app_session = service(browser, "contest", "session", session_token=delegated_token).json()["data"]
    assert app_session["permissions"] == access["permissions"]
    introspection = service(browser, "contest", f"sessions/{app_session['session_id']}/introspect").json()["data"]
    assert introspection["permissions"] == access["permissions"]
    header = browser.get("/api/header-session", headers={"Cookie": f"{COOKIE}={delegated_token}", "Origin": CONTEST})
    assert header.json()["data"]["permissions"] == access["permissions"]
    assert header.headers["Access-Control-Allow-Origin"] == CONTEST
    assert admin(browser, "users", delegated_token).status_code == 403
    assert admin(browser, f"users/{user}", delegated_token).status_code == 403
    assert admin(browser, "mail/deliveries", delegated_token).status_code == 403
    assert admin(browser, "mail/logs", delegated_token).status_code == 200
    assert admin(browser, "identity-audit", delegated_token).status_code == 403
    assert admin(browser, "operators", delegated_token).status_code == 403
    lookup = admin(browser, "users/lookup", delegated_token, search="selected_user").json()["data"]["items"][0]
    assert set(lookup) == {"account_id", "email", "display_name", "handle", "is_service_master", "suspended", "can_access_admin", "avatar_emoji", "avatar_url"}
    assert lookup["account_id"] == user
    assert admin(browser, f"users/{user}/update", delegated_token, display_name="New").status_code == 422
    assert admin(browser, f"users/{user}/update", delegated_token, display_name="New", confirm=1).status_code == 422
    changed = admin(browser, f"users/{user}/update", delegated_token, display_name="New", confirm=True).json()["data"]
    assert changed["display_name"] == "New" and "sessions" not in changed
    assert admin(browser, f"users/{user}/suspend", delegated_token, reason=REASON, confirm=True).status_code == 403

    available = f"users/{user}/handle-availability"
    assert admin(browser, available, delegated_token, handle="delegate_op").json()["data"]["available"] is False
    assert admin(browser, available, delegated_token, handle="corrected_user").json()["data"]["available"] is True
    assert admin(browser, f"users/{user}/update", delegated_token, handle="corrected_user", confirm=True).status_code == 200
    locked = admin(browser, available, delegated_token, handle="second_change").json()["data"]
    assert not locked["available"] and locked["handle_change_available_at"] > int(time())
    assert admin(browser, f"users/{user}/update", delegated_token, handle="second_change", confirm=True).json()["error"]["code"] == "handle_change_cooldown"
    assert admin(browser, f"users/{user}/update", delegated_token, display_name="Independent", confirm=True).status_code == 200

    assert admin(browser, f"operators/{delegated}/remove", owner_token).status_code == 200
    assert admin(browser, "session", delegated_token).status_code == 403
    assert service(browser, "contest", "session", session_token=delegated_token).json()["data"]["permissions"] == []
    audit = admin(browser, "identity-audit", owner_token).json()["data"]["items"]
    assert [row["action"] for row in audit] == ["operator.permissions.remove", *(["account.update"] * 3),
                                               "operator.permissions.set", "operator.permissions.set"]


def test_suspension_revokes_cookies_linked_sessions_and_service_tokens_and_requires_proof(system):
    browser, settings = system
    _, owner_token = master(browser, settings)
    delegated, delegated_token = create_user(browser, "moderator@example.org", "moderator_op")
    user, user_token = create_user(browser, USER, "selected_user")
    contest = service(browser, "contest", "session", session_token=user_token).json()["data"]
    problems = service(browser, "problems", "session", session_token=user_token, issue_access_token=True).json()["data"]
    target = f"users/{user}"
    old_cookie = {"Cookie": f"{COOKIE}={user_token}"}
    assert admin(browser, f"operators/{delegated}/set", owner_token, permissions=["users.suspend"]).status_code == 200
    assert admin(browser, f"{target}/suspend", delegated_token, reason="  \n", confirm=True).status_code == 422
    assert admin(browser, f"{target}/suspend", delegated_token, reason=REASON, confirm=True).status_code == 200
    assert admin(browser, f"{target}/unsuspend", delegated_token, confirm=True).status_code == 403
    assert_suspended(service(browser, "contest", "session", session_token=user_token))
    assert_suspended(service(browser, "contest", f"sessions/{contest['session_id']}/introspect"))
    assert_suspended(service(browser, "problems", "access-token/introspect", access_token=problems["access_token"]))
    unauthorized = service(browser, "editor", f"sessions/{contest['session_id']}/introspect")
    assert unauthorized.status_code == 401 and REASON not in unauthorized.text
    assert_suspended(browser.get("/api/account", headers=old_cookie))
    header = browser.get("/api/header-session", headers=old_cookie | {"Origin": CONTEST})
    assert header.json()["data"] == {"signed_in": False, "account_suspended": True, "suspension_reason": REASON}
    assert header.headers["Access-Control-Allow-Origin"] == CONTEST
    assert browser.get("/api/browser?resume=true", headers=old_cookie).json()["data"]["suspension_reason"] == REASON

    browser.cookies.clear()
    options = browser.post("/api/auth/login-options", headers={"Origin": ORIGIN}, json={"identifier": USER})
    assert options.json() == {"data": {"method": "otp"}}
    proof = otp(browser, USER)
    assert_suspended(login(browser, proof))
    assert login(browser, proof).json()["error"]["code"] == "invalid_credentials"
    assert not browser.cookies.get(COOKIE)
    with connect(settings.database_path) as db:
        assert not db.execute("SELECT 1 FROM sessions WHERE account_id = ?", (user,)).fetchone()
        assert not db.execute("SELECT 1 FROM access_tokens").fetchone()

    assert admin(browser, f"operators/{delegated}/set", owner_token, permissions=["users.unsuspend"]).status_code == 200
    assert admin(browser, f"{target}/unsuspend", delegated_token, confirm=True).json()["data"]["suspended"] is False
    assert browser.get("/api/header-session", headers=old_cookie).json()["data"] == {"signed_in": False}
    assert login(browser, otp(browser, USER)).status_code == 200
    assert browser.cookies.get(COOKIE) != user_token


def test_email_correction_preserves_membership_and_reminder_dedupe(system):
    browser, settings = system
    _, owner_token = master(browser, settings)
    operator, operator_token = create_user(browser, "editor-operator@example.org", "editor_operator")
    second, _ = create_user(browser, "view-operator@example.org", "view_operator")
    user, user_token = create_user(browser, USER, "selected_user")
    assert admin(browser, f"operators/{operator}/set", owner_token, permissions=["users.update"]).status_code == 200
    assert admin(browser, f"operators/{second}/set", owner_token, permissions=["contest.owner.assign"]).status_code == 200
    assert admin(browser, f"users/{second}/update", operator_token, confirm=True,
                 email="controlled@example.org").status_code == 403
    payload = {"sender": "contest", "delivery_id": "reminder", "recipient": USER,
               "subject": "대회 시작 알림", "body_text": "기존 참가자 안내"}
    with connect(settings.database_path, write=True) as db:
        assert mail.enqueue(db, **payload)["status"] == "queued"

    target = f"users/{user}/update"
    new_email = "new-email@example.org"
    assert admin(browser, target, operator_token, email=new_email, confirm=True).status_code == 200
    assert service(browser, "contest", "session", session_token=user_token).status_code == 401
    for lookup_email in (USER, new_email):
        lookup = service(browser, "contest", "accounts/by-email", email=lookup_email).json()["data"]
        assert (lookup["account_id"], lookup["email"], lookup["membership_email"]) == (user, new_email, USER)
    directory = admin(browser, f"users/{user}", owner_token).json()["data"]
    assert directory["membership_email"] == USER
    browser.cookies.clear()
    alias_options = browser.post("/api/auth/login-options", headers={"Origin": ORIGIN}, json={"identifier": USER})
    assert alias_options.status_code == 409 and alias_options.json()["error"]["code"] == "email_in_use"
    assert browser.post("/api/auth/otp/request", headers={"Origin": ORIGIN}, json={"identifier": USER}).status_code == 409
    assert login(browser, otp(browser, new_email)).status_code == 200
    session = service(browser, "contest", "session", session_token=browser.cookies.get(COOKIE)).json()["data"]
    assert (session["account_id"], session["email"], session["membership_email"]) == (user, new_email, USER)

    now = int(time())
    with connect(settings.database_path, write=True) as db:
        job = mail.claim(db, now=now, lease_seconds=30, max_attempts=3)
        assert job.recipient == new_email
        assert mail.enqueue(db, **payload)["status"] == "sending"
        assert mail.settle(db, job, now=now, sent=False, retry_at=now + 2)
    assert admin(browser, target, operator_token, email="latest-email@example.org", confirm=True).status_code == 200
    with connect(settings.database_path, write=True) as db:
        retry = mail.claim(db, now=now + 2, lease_seconds=30, max_attempts=3)
        assert retry.recipient == new_email  # Keep the recipient stable for the provider's idempotency key.


def test_judge_permission_authority_and_shared_asset_cors(system):
    browser, settings = system
    _, owner_token = master(browser, settings)
    delegated, delegated_token = create_user(browser, "judge-reader@example.org", "judge_reader")
    delegated_scopes = ["judge.queue.view", "users.view"]
    assert admin(browser, f"operators/{delegated}/set", owner_token, permissions=delegated_scopes).status_code == 200
    assert admin(browser, "judge-access", delegated_token).status_code == 401
    assert admin(browser, "session", delegated_token, key=JUDGE_KEY).status_code == 401
    access = admin(browser, "judge-access", delegated_token, key=JUDGE_KEY)
    assert access.json() == {"data": {"permissions": ["judge.queue.view"]}}
    inspection = ["judge.inspection.view", "judge.inspection.rejudge"]
    assert admin(browser, f"operators/{delegated}/set", owner_token, permissions=delegated_scopes + inspection).status_code == 200
    assert set(admin(browser, "judge-access", delegated_token, key=JUDGE_KEY).json()["data"]["permissions"]) == {
        "judge.queue.view", *inspection}
    assert admin(browser, f"operators/{delegated}/set", owner_token, permissions=delegated_scopes).status_code == 200
    assert admin(browser, "judge-access", delegated_token, key=JUDGE_KEY).json() == access.json()
    for extension in ("js", "css"):
        asset = "/static/zoj-shared/v9/zoj-account-suspension." + extension
        assert browser.get(asset, headers={"Origin": CONTEST}).headers["Access-Control-Allow-Origin"] == CONTEST
        assert "Access-Control-Allow-Origin" not in browser.get(asset, headers={"Origin": "https://foreign.example.org"}).headers


PROBLEM_SCOPES = {
    "problems.content.view", "problems.content.update", "problems.judge.view", "problems.judge.update", "problems.rejudge",
}


def test_problem_grants_are_explicit_and_admin_access_is_read_only(system):
    browser, settings = system
    _, owner_token = master(browser, settings)
    delegated, token = create_user(browser, "problem-operator@example.org", "problem_operator")
    legacy_scopes = ["problems.review.view", "problems.review.decide"]
    assert admin(browser, f"operators/{delegated}/set", owner_token, permissions=legacy_scopes).status_code == 200
    catalog = admin(browser, "permissions", owner_token).json()["data"]["permissions"]
    assert PROBLEM_SCOPES <= {item["code"] for item in catalog}

    def snapshot():
        with connect(settings.database_path) as db:
            return tuple(db.iterdump())

    before = snapshot()
    for _ in range(2):
        response = service(browser, "problems", "admin-access", session_token=token)
        assert response.status_code == 200, response.text
        assert response.json()["data"] == {
            "account_id": delegated, "is_service_master": False, "can_access_admin": True,
            "permissions": sorted(legacy_scopes),
        }
    assert snapshot() == before  # No client link, tokens, activity or session touches.

    for scope in sorted(PROBLEM_SCOPES):
        assert admin(browser, f"operators/{delegated}/set", owner_token, permissions=[scope, "users.view"]).status_code == 200
        assert service(browser, "problems", "admin-access", session_token=token).json()["data"]["permissions"] == [scope]
    access = service(browser, "problems", "admin-access", session_token=owner_token).json()["data"]
    assert access["is_service_master"] and PROBLEM_SCOPES <= set(access["permissions"])
    assert all(scope.startswith("problems.") for scope in access["permissions"])

    assert admin(browser, f"operators/{delegated}/remove", owner_token).status_code == 200
    assert service(browser, "problems", "admin-access", session_token=token).status_code == 403


def test_problem_admin_access_requires_service_and_live_unsuspended_session(system):
    browser, settings = system
    _, owner_token = master(browser, settings)
    delegated, token = create_user(browser, "problem-auditor@example.org", "problem_auditor")
    assert admin(browser, f"operators/{delegated}/set", owner_token, permissions=["problems.judge.view"]).status_code == 200
    path = "/api/services/problems/admin-access"
    assert browser.post(path, json={"session_token": token}).status_code == 401
    assert browser.post(path, json={"session_token": token}, headers={"Authorization": "Bearer " + ADMIN_KEY}).status_code == 401
    assert service(browser, "editor", "admin-access", session_token=token).status_code == 403
    assert service(browser, "problems", "admin-access", session_token="missing").status_code == 401
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET suspended_at = 1, suspension_reason = ? WHERE account_id = ?", (REASON, delegated))
    # Even a retained historical session cannot bypass the account's flag.
    assert_suspended(service(browser, "problems", "admin-access", session_token=token))
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET suspended_at = NULL, suspension_reason = NULL WHERE account_id = ?", (delegated,))
    assert admin(browser, f"users/{delegated}/suspend", owner_token, reason=REASON, confirm=True).status_code == 200
    assert_suspended(service(browser, "problems", "admin-access", session_token=token))


def test_problem_admin_access_cannot_refresh_an_expired_session(system):
    browser, settings = system
    _, owner_token = master(browser, settings)
    delegated, token = create_user(browser, "expired-problem@example.org", "expired_problem")
    assert admin(browser, f"operators/{delegated}/set", owner_token, permissions=["problems.content.update"]).status_code == 200
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE sessions SET expires_at = 1 WHERE account_id = ?", (delegated,))
    with connect(settings.database_path) as db:
        before = tuple(db.iterdump())
    assert service(browser, "problems", "admin-access", session_token=token).status_code == 401
    with connect(settings.database_path) as db:
        assert tuple(db.iterdump()) == before


def test_problem_author_directory_is_read_only_and_does_not_grant_execution(system):
    browser, settings = system
    owner, owner_token = master(browser, settings)
    author, _ = create_user(browser, USER, "problem_author")
    operator, _ = create_user(browser, "operator@example.org", "problem_editor")
    assert admin(browser, f"operators/{operator}/set", owner_token,
                 permissions=["problems.judge.update", "users.view"]).status_code == 200
    with connect(settings.database_path) as db:
        before = list(db.iterdump())
    for _ in range(2):
        normal = service(browser, "problems", "author-access", account_id=author)
        assert normal.status_code == 200
        assert normal.json()["data"] == {"account_id": author, "is_service_master": False,
                                         "can_access_admin": False, "permissions": []}
        delegated = service(browser, "problems", "author-access", account_id=operator)
        assert delegated.json()["data"]["permissions"] == ["problems.judge.update"]
        canonical = service(browser, "problems", "author-access", account_id=owner).json()["data"]
        assert canonical["is_service_master"] and "problems.content.update" in canonical["permissions"]
        assert all(scope.startswith("problems.") for scope in canonical["permissions"])
    with connect(settings.database_path) as db:
        assert list(db.iterdump()) == before
    # A directory result cannot replace a live session at execution endpoints.
    assert service(browser, "problems", "admin-access", session_token=author).status_code == 401
    assert admin(browser, f"operators/{operator}/remove", owner_token).status_code == 200
    assert service(browser, "problems", "author-access", account_id=operator).json()["data"]["permissions"] == []


def test_problem_author_directory_rejects_untrusted_clients_and_suspended_accounts(system):
    browser, settings = system
    _, owner_token = master(browser, settings)
    author, _ = create_user(browser, USER, "suspended_author")
    assert browser.post("/api/services/problems/author-access", json={"account_id": author}).status_code == 401
    assert service(browser, "editor", "author-access", account_id=author).status_code == 403
    assert service(browser, "problems", "author-access", account_id="missing").status_code == 404
    assert admin(browser, f"users/{author}/suspend", owner_token, reason=REASON, confirm=True).status_code == 200
    assert_suspended(service(browser, "problems", "author-access", account_id=author))


def test_admin_can_read_canonical_avatar_choices_without_credentials(system):
    browser, settings = system
    origin = settings.client_origins["admin"]
    path = "/static/avatar-emoji.json"

    response = browser.get(path, headers={"Origin": origin})

    assert response.status_code == 200
    assert response.headers["Access-Control-Allow-Origin"] == origin
    assert "Access-Control-Allow-Credentials" not in response.headers
    assert response.headers["Vary"] == "Origin"
    assert response.json() == browser.get(path).json()
    foreign = browser.get(path, headers={"Origin": "https://foreign.example.org"})
    assert "Access-Control-Allow-Origin" not in foreign.headers


def test_action_only_inquiry_and_mail_lookups_minimize_disclosure(system):
    browser, settings = system
    settings.smtp_host = "smtp.example.org"
    settings.smtp_from_email = "sso-test@example.org"
    _, owner_token = master(browser, settings)
    delegate, token = create_user(browser, "desk@example.org", "service_desk")
    assert admin(browser, f"operators/{delegate}/set", owner_token,
                 permissions=["inquiries.update", "mail.delivery.manage"]).status_code == 200
    with connect(settings.database_path, write=True) as db:
        inquiry_id = contact.create(db, settings, service="editor", title="Editor fixture", name="Private person",
                                    email="private@example.org", message="Private message", now=int(time()))
        mail.enqueue(db, sender="contest", delivery_id="reminder-fixture", recipient=USER,
                     subject="Private subject", body_text="Private contents")

    assert admin(browser, "inquiries", token).status_code == 403
    assert admin(browser, "mail/deliveries", token).status_code == 403
    inquiry_result = admin(browser, "inquiries/lookup", token, search="fixture")
    assert inquiry_result.json()["data"] == {"items": [{"contact_inquiry_id": inquiry_id, "title": "Editor fixture",
                                                       "status": "pending", "service": "editor"}], "total_count": 1}
    response = admin(browser, f"inquiries/{inquiry_id}/answer", token, answer_body="확인했습니다")
    assert response.json()["data"]["status"] == "answered" and "Private" not in response.text
    assert admin(browser, "inquiries/lookup", token).json()["data"] == {"items": [], "total_count": 0}

    queued = admin(browser, "mail/deliveries/lookup", token, search="reminder")
    assert queued.json()["data"] == {"items": [{"delivery_id": "reminder-fixture", "sender": "contest", "status": "queued"}],
                                      "total_count": 1}
    cancel = admin(browser, "mail/deliveries/reminder-fixture/cancel", token, sender="contest", confirm=True)
    assert cancel.json()["data"]["status"] == "canceled"
    assert admin(browser, "mail/deliveries/lookup", token, search="reminder").json()["data"]["items"] == []


def test_cross_service_attempts_and_visits_are_permission_scoped(system):
    browser, settings = system
    _, owner = master(browser, settings)
    _, user = create_user(browser, USER, "visitor")
    assert admin(browser, "platform-access", user).status_code == 403
    assert admin(browser, "platform-access", owner, key=JUDGE_KEY).status_code in (401, 403)
    headers = {"Origin": ORIGIN}
    body = {"identifier": "visitor", "client": "problems", "next": "/problems/123?secret=not-for-log"}
    assert browser.post("/api/auth/login-options", json=body, headers=headers).status_code == 200
    assert browser.post("/api/auth/password", json={**body, "password": "bad-secret"}, headers=headers).status_code == 401
    proof = browser.post("/api/auth/otp/request", json=body, headers=headers).json()["data"]
    invalid = str((int(proof["demo_code"]) + 1) % 10**6).zfill(6)
    assert login(browser, {"challenge_id": proof["challenge_id"], "code": invalid}).status_code == 401
    assert login(browser, {"challenge_id": proof["challenge_id"], "code": proof["demo_code"]}).status_code == 200
    user = browser.cookies.get(COOKIE)
    for name in ("problems", "editor", "contest"):
        for _ in range(2):
            assert service(browser, name, "session", session_token=user).status_code == 200
    assert browser.get("/api/header-session", headers={"Origin": settings.home_origin}).status_code == 200
    assert browser.get("/api/account").status_code == 200
    assert admin(browser, "session", owner).status_code == 200
    result = admin(browser, "platform-access", owner, outcome="access").json()["data"]
    assert sorted(e["platform"] for e in result["items"]) == ["admin","contest","editor","home","problems","sso"]
    assert all(e["client_ip"] is None for e in result["items"] if e["platform"] in SERVICE_KEYS)
    assert [e["platform"] for e in admin(browser, "platform-access", owner, operators_only=True,
                                         outcome="access").json()["data"]["items"]] == ["admin"]
    result = admin(browser, "platform-access", owner, platform="problems", search="VISITOR")
    assert all(secret not in result.text for secret in ("bad-secret", proof["challenge_id"], "not-for-log", user, owner))
    assert [e["outcome"] for e in result.json()["data"]["items"]] == [
        "access", "success", "failed", "attempt", "failed", "attempt",
    ]
    page = admin(browser, "platform-access", owner, search=USER, outcome="failed", limit=1).json()["data"]
    assert page["stats"]["failed_count"] == 2
    assert page["items"][0]["event_type"] == "otp_login"
    page = admin(browser, "platform-access", owner, search=USER, outcome="failed", limit=1,
                 before=int(page["next_cursor"])).json()["data"]
    assert page["items"][0]["event_type"] == "password_login"
    assert not page["next_cursor"]


def test_mail_history_tracks_actual_dispatch_and_masks_proofs(system):
    from zoj_sso import mail
    import time

    browser, settings = system
    _, owner = master(browser, settings)
    now = int(time.time())
    with connect(settings.database_path, write=True) as db:
        mail.enqueue(db, sender="sso", source_platform="editor", delivery_id="verified", recipient=USER,
                     subject="인증번호 123456", body_text="private body", body_html="<div>private</div>")
        job = mail.claim(db, now=now+1, lease_seconds=30, max_attempts=2)
        assert mail.settle(db, job, now=now+2, sent=True)
        mail.enqueue(db, sender="problems", delivery_id="canceled", recipient=USER,
                     subject="그룹 초대", body_text="https://example.org/token?secret=x")
        mail.cancel(db, "problems", "canceled")
    result = admin(browser, "mail/logs", owner, search=USER)
    assert all(secret not in result.text for secret in ("123456","private","secret=x","payload_hash","lease_token"))
    records = {row["delivery_id"]: row for row in result.json()["data"]["items"]}
    assert records["verified"]["recipient_email"] == USER
    assert records["verified"]["sender"] == "sso" and records["verified"]["platform"] == "editor"
    assert records["canceled"]["subject"] == "그룹 초대"
    assert admin(browser, "mail/logs", owner, platform="editor").json()["data"]["total_count"] == 1
    assert USER not in admin(browser, "mail/deliveries", owner).text


def test_access_migration_is_idempotent_and_does_not_reset_retention(system):
    from zoj_sso.store import initialize, prune_account_activity
    import time

    browser, settings = system
    _, owner = master(browser, settings)
    with connect(settings.database_path, write=True) as db:
        db.execute("DROP TABLE access_events")
    initialize(settings.database_path)
    initialize(settings.database_path)
    events = admin(browser, "platform-access", owner).json()["data"]["items"]
    assert [e["event_type"] for e in events] == ["otp_login"]
    with connect(settings.database_path, write=True) as db:
        prune_account_activity(db, int(time.time()) + 91 * 86400)
    initialize(settings.database_path)
    assert admin(browser, "platform-access", owner).json()["data"]["items"] == []

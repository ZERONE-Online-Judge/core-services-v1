import time

from fastapi.testclient import TestClient

from zoj_sso import mail
from zoj_sso.main import create_app
from zoj_sso.settings import Settings
from zoj_sso.store import connect


ORIGIN = "http://sso.local.test"
ORIGINS = {name: f"http://{name}.local.test" for name in ("contest", "editor", "problems")}
SECRETS = {name: f"test-only-service-key-for-{name}" * 2 for name in ORIGINS}


def config(tmp_path, **changes):
    return Settings(
        _env_file=None, database_path=tmp_path / "sso.sqlite3", public_origin=ORIGIN,
        client_origins=ORIGINS, client_secrets=SECRETS, **changes,
    )


def post(browser, client, path, payload=None):
    return browser.post(f"/api/services/{client}/mail{path}", json=payload,
                        headers={"Authorization": f"Bearer {SECRETS[client]}"})


def test_service_scope_and_idempotent_delivery(tmp_path):
    settings = config(tmp_path, smtp_host="127.0.0.1", smtp_from_email="no-reply@example.com")
    message = dict(delivery_id="test-delivery", recipient="participant@example.com", subject="대회 안내", body_text="확인해 주세요.")
    with TestClient(create_app(settings)) as browser:
        assert browser.post("/api/services/contest/mail", json=message).status_code == 401
        assert post(browser, "contest", "", {**message, "subject": "Hi\r\nBcc: external@example.com"}).status_code == 422
        submitted = post(browser, "contest", "", message)
        assert submitted.status_code == 202
        assert submitted.json()["data"] == {"delivery_id": "test-delivery", "status": "queued", "sent_at": None}
        assert post(browser, "contest", "", message).json() == submitted.json()
        assert post(browser, "contest", "", {**message, "subject": "Changed"}).status_code == 409
        assert post(browser, "editor", "/test-delivery").status_code == 404
        assert post(browser, "editor", "/test-delivery/cancel").status_code == 404
        assert post(browser, "editor", "", message).status_code == 202
        assert post(browser, "problems", "", message).status_code == 202
        assert post(browser, "contest", "/test-delivery/cancel").json()["data"]["status"] == "canceled"
        assert post(browser, "contest", "/test-delivery").json()["data"]["status"] == "canceled"
        assert post(browser, "contest", "", message).json()["data"]["status"] == "canceled"
        assert post(browser, "editor", "/test-delivery").json()["data"]["status"] == "queued"


def test_otp_and_mail_are_queued_in_one_transaction(tmp_path, monkeypatch):
    settings = config(tmp_path, smtp_host="127.0.0.1", smtp_from_email="no-reply@example.com")
    accepted = []
    enqueue = mail.enqueue

    def capture(db, **message):
        assert db.execute("SELECT count(*) FROM otp_challenges").fetchone()[0] == 1
        accepted.append(message)
        return enqueue(db, **message)

    monkeypatch.setattr(mail, "enqueue", capture)
    with TestClient(create_app(settings)) as browser:
        response = browser.post("/api/auth/otp/request", headers={"Origin": ORIGIN},
                                json={"identifier": "participant@example.com"})
        assert response.status_code == 200
        assert "demo_code" not in response.json()["data"]
    [delivery] = accepted
    assert delivery["sender"] == "sso" and delivery["priority"] > 0
    assert abs(delivery["expires_at"] - int(time.time()) - settings.otp_ttl_seconds) < 5
    with connect(settings.database_path) as db:
        assert mail.lookup(db, "sso", delivery["delivery_id"])["status"] == "queued"

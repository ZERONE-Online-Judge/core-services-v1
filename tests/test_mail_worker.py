import base64
import io
import json
import smtplib
import time
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, Event, Thread
from urllib.error import HTTPError

import pytest

from zoj_sso import mail_worker
from zoj_sso.mail import MailConflict, cancel, claim, configured, enqueue, lookup, prune_receipts, settle
from zoj_sso.settings import Settings
from zoj_sso.store import connect, initialize


@pytest.fixture
def settings(tmp_path):
    value = Settings(
        _env_file=None, database_path=tmp_path / "identity.sqlite3", smtp_host="smtp.example.org",
        smtp_from_email="ZOJ <account@example.org>", smtp_username="zoj", smtp_password="test-smtp-password",
    )
    initialize(value.database_path)
    return value


def queued(db, delivery_id="notice", sender="contest", **extra):
    values = {
        "recipient": "member@example.org", "subject": "알림", "body_text": "본문",
        "body_html": '<p>본문<img src="cid:zoj-wordmark"></p>',
    }
    return enqueue(db, sender=sender, delivery_id=delivery_id, **(values | extra))


def test_receipts_are_idempotent_and_sender_scoped_after_payload_is_removed(settings, monkeypatch):
    with connect(settings.database_path, write=True) as db:
        first = queued(db)
        assert first == queued(db)
        with pytest.raises(MailConflict):
            queued(db, body_text="다른 내용")
        assert first == {"delivery_id": "notice", "status": "queued", "sent_at": None}
        assert queued(db, sender="editor") == first
        assert lookup(db, "problems", "notice") is None

    monkeypatch.setattr(mail_worker, "deliver", lambda *_: None)
    assert mail_worker.process_next(settings)
    with connect(settings.database_path, write=True) as db:
        receipt = lookup(db, "contest", "notice")
        assert receipt["status"] == "sent"
        assert receipt["sent_at"] <= int(time.time())
        assert queued(db) == receipt
        with pytest.raises(MailConflict):
            queued(db, body_html=None)
        record = db.execute(
            "SELECT recipient,subject,body_text,body_html FROM mail_deliveries WHERE sender='contest'",
        ).fetchone()
        assert tuple(record) == (None, None, None, None)
        prune_receipts(db, receipt["sent_at"] + 1)
        assert lookup(db, "contest", "notice") is None
        assert lookup(db, "editor", "notice") == first


def test_otp_priority_cancel_expiry_and_recovered_lease(settings):
    expired_at = int(time.time())
    with connect(settings.database_path, write=True) as db:
        queued(db)
        queued(db, "an-old-otp", "sso", expires_at=expired_at, priority=100)
        queued(db, "otp", "sso", expires_at=expired_at + 300, priority=100)
        queued(db, "cancel")
        assert cancel(db, "contest", "cancel")["status"] == "canceled"
        assert cancel(db, "contest", "cancel")["status"] == "canceled"
        assert cancel(db, "contest", "unknown") is None
        now = int(time.time())
        otp = claim(db, now=now, lease_seconds=10, max_attempts=3)
        assert otp.delivery_id == "otp"
        assert lookup(db, "sso", "an-old-otp")["status"] == "failed"
        assert cancel(db, "sso", "otp")["status"] == "sending"
        notice = claim(db, now=now + 1, lease_seconds=10, max_attempts=3)
        assert notice.delivery_id == "notice"
        recovered = claim(db, now=now + 10, lease_seconds=10, max_attempts=3)
        assert recovered.delivery_id == otp.delivery_id
        assert recovered.lease_token != otp.lease_token
        assert recovered.attempts == 2
        assert not settle(db, otp, now=now + 10, sent=True)
        assert settle(db, recovered, now=now + 10, sent=True)
        assert cancel(db, "sso", "otp")["sent_at"] == now + 10


def test_retry_and_terminal_failure_remove_recipient(settings, monkeypatch):
    with connect(settings.database_path, write=True) as db:
        queued(db)
    now = int(time.time())

    def limited(*_):
        raise mail_worker.DeliveryFailure("rate_limit", retryable=True, retry_after=30)

    monkeypatch.setattr(mail_worker, "deliver", limited)
    assert mail_worker.process_next(settings)
    assert not mail_worker.process_next(settings)
    with connect(settings.database_path, write=True) as db:
        assert lookup(db, "contest", "notice")["status"] == "queued"
        row = db.execute("SELECT available_at, attempts FROM mail_deliveries").fetchone()
        assert row["available_at"] >= now + 30
        assert row["attempts"] == 1
        db.execute("UPDATE mail_deliveries SET available_at = ?", (now,))

    settings.mail_max_attempts = 2
    assert mail_worker.process_next(settings)
    with connect(settings.database_path) as db:
        assert lookup(db, "contest", "notice")["status"] == "failed"
        assert db.execute("SELECT recipient FROM mail_deliveries").fetchone()[0] is None


def test_network_deliveries_can_run_in_parallel_without_sqlite_writer_lock(settings, monkeypatch):
    with connect(settings.database_path, write=True) as db:
        queued(db, "first")
        queued(db, "second")

    simultaneous = Barrier(2, timeout=2)

    def send(_, job, __):
        simultaneous.wait()
        # A SQLite write can finish while either provider call is in flight.
        with connect(settings.database_path, write=True) as db:
            assert lookup(db, "contest", job.delivery_id)["status"] == "sending"

    monkeypatch.setattr(mail_worker, "deliver", send)
    with ThreadPoolExecutor(max_workers=2) as pool:
        sends = [pool.submit(mail_worker.process_next, settings) for _ in range(2)]
        assert all(job.result(timeout=3) for job in sends)
    with connect(settings.database_path) as db:
        assert lookup(db, "contest", "first")["status"] == "sent"
        assert lookup(db, "contest", "second")["status"] == "sent"


def test_smtp_keeps_wordmark_and_stable_message_id(settings, monkeypatch):
    delivered = []

    class SMTP:
        def __init__(self, host, port, timeout):
            assert (host, port) == ("smtp.example.org", 587)
            assert timeout > 0

        def starttls(self, *, context):
            assert context.check_hostname

        def login(self, user, password):
            assert (user, password) == ("zoj", "test-smtp-password")

        def send_message(self, message):
            delivered.append(message)

        def close(self):
            return None

    with connect(settings.database_path, write=True) as db:
        queued(db)
        job = claim(db, now=int(time.time()), lease_seconds=60, max_attempts=5)
    monkeypatch.setattr(smtplib, "SMTP", SMTP)
    assert configured(settings)
    mail_worker.deliver(settings, job)
    mail_worker.deliver(settings, job)
    assert delivered[0]["Message-ID"] == delivered[1]["Message-ID"]
    assert delivered[0].get_body(preferencelist=("plain",)).get_content().strip() == "본문"
    assert delivered[0].get_body(preferencelist=("html",)).get_content().startswith("<p>본문")
    assert any(part["Content-ID"] == "<zoj-wordmark>" for part in delivered[0].walk())


def test_resend_reuses_provider_key_and_retry_after(settings, monkeypatch):
    from pydantic import SecretStr

    settings.mail_provider = "resend"
    settings.resend_api_key = SecretStr("test-resend-key")
    settings.resend_api_url = "https://provider.example.org/emails"
    requests = []

    def provider(request, *, timeout):
        requests.append(request)
        assert timeout > 0
        if len(requests) == 1:
            raise HTTPError(request.full_url, 429, "rate limit", {"Retry-After": "11"}, io.BytesIO(b"{}"))
        return io.BytesIO(b'{"id":"provider-receipt"}')

    monkeypatch.setattr(mail_worker.HTTP, "open", provider)
    with connect(settings.database_path, write=True) as db:
        queued(db)
        job = claim(db, now=int(time.time()), lease_seconds=60, max_attempts=5)
    with pytest.raises(mail_worker.DeliveryFailure) as failure:
        mail_worker.deliver(settings, job)
    assert failure.value.retryable
    assert failure.value.retry_after == 11
    mail_worker.deliver(settings, job)
    assert requests[0].get_header("Idempotency-key") == requests[1].get_header("Idempotency-key") == "zoj-mail/contest/notice"
    assert requests[1].full_url == "https://provider.example.org/emails"
    assert requests[1].get_header("Authorization") == "Bearer test-resend-key"
    attachment = json.loads(requests[1].data)["attachments"][0]
    assert attachment["content_id"] == "zoj-wordmark"
    assert base64.b64decode(attachment["content"]) == mail_worker.WORDMARK.read_bytes()


def test_worker_processes_persistent_queue_and_stops(settings, monkeypatch):
    with connect(settings.database_path, write=True) as db:
        queued(db)
    dispatched = Event()
    stopped = Event()
    monkeypatch.setattr(mail_worker, "deliver", lambda *_: dispatched.set())
    worker = Thread(target=mail_worker.run, args=(settings, stopped), daemon=True)
    worker.start()
    try:
        assert dispatched.wait(3)
    finally:
        stopped.set()
        worker.join(3)
    assert not worker.is_alive()
    with connect(settings.database_path) as db:
        assert lookup(db, "contest", "notice")["status"] == "sent"

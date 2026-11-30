"""Deliver the shared mail outbox to the configured upstream provider."""

import base64
import json
import logging
import signal
import smtplib
import sqlite3
import ssl
import time
from concurrent.futures import ThreadPoolExecutor
from email.message import EmailMessage
from email.utils import parseaddr
from pathlib import Path
from threading import Event, Lock
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

from .mail import MailJob, claim, configured, prune_receipts, settle
from .settings import Settings
from .store import connect, digest, initialize, prune_account_activity

LOGGER = logging.getLogger("zoj_sso.mail_worker")
WORDMARK = Path(__file__).parent / "static" / "mail-wordmark.png"
CID = "zoj-wordmark"


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


HTTP = build_opener(ProxyHandler({}), _NoRedirect())


class DeliveryFailure(Exception):
    def __init__(self, category: str, *, retryable: bool, retry_after: int = 0):
        super().__init__(category)
        self.category = category
        self.retryable = retryable
        self.retry_after = retry_after


class RateLimit:
    """Space requests across the delivery threads of this one worker."""

    def __init__(self, rate: float, stop: Event):
        self.interval = 1 / rate if rate > 0 else 0
        self.next_request = 0.0
        self.lock = Lock()
        self.stop = stop

    def wait(self):
        if not self.interval:
            return
        with self.lock:
            now = time.monotonic()
            when = max(now, self.next_request)
            self.next_request = when + self.interval
        if self.stop.wait(when - now):
            raise DeliveryFailure("worker_stopping", retryable=True)


def _wordmark(job: MailJob) -> bytes | None:
    if job.body_html and f"cid:{CID}" in job.body_html:
        return WORDMARK.read_bytes()
    return None


def _smtp_error(code: int) -> DeliveryFailure:
    retryable = 400 <= code < 500
    return DeliveryFailure("smtp_temporary_failure" if retryable else "smtp_rejected", retryable=retryable)


def _send_smtp(settings: Settings, job: MailJob, timeout: int):
    message = EmailMessage()
    message["From"] = settings.smtp_from_email
    message["To"] = job.recipient
    message["Subject"] = job.subject
    domain = parseaddr(settings.smtp_from_email)[1].rpartition("@")[2] or "zoj.kr"
    message["Message-ID"] = "<" + digest(f"{job.sender}/{job.delivery_id}") + "@" + domain + ">"
    message.set_content(job.body_text)
    if job.body_html:
        message.add_alternative(job.body_html, subtype="html")
        wordmark = _wordmark(job)
        if wordmark:
            message.get_payload()[-1].add_related(
                wordmark, maintype="image", subtype="png", cid=f"<{CID}>",
                filename="zerone-online-judge.png", disposition="inline",
            )
    try:
        smtp = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=timeout)
        try:
            if settings.smtp_use_tls:
                smtp.starttls(context=ssl.create_default_context())
            if settings.smtp_username:
                password = settings.smtp_password.get_secret_value() if settings.smtp_password else ""
                smtp.login(settings.smtp_username, password)
            smtp.send_message(message)
        finally:
            smtp.close()
    except smtplib.SMTPRecipientsRefused as error:
        raise _smtp_error(next(iter(error.recipients.values()))[0]) from None
    except smtplib.SMTPResponseException as error:
        raise _smtp_error(error.smtp_code) from None
    except smtplib.SMTPNotSupportedError:
        raise DeliveryFailure("smtp_not_supported", retryable=False) from None
    except ssl.SSLCertVerificationError:
        raise DeliveryFailure("smtp_certificate", retryable=False) from None
    except (OSError, smtplib.SMTPException):
        raise DeliveryFailure("smtp_connection_error", retryable=True) from None


def _send_resend(settings: Settings, job: MailJob, timeout: int):
    body = {
        "from": settings.resend_from_email or settings.smtp_from_email,
        "to": [job.recipient], "subject": job.subject, "text": job.body_text,
    }
    if job.body_html:
        body["html"] = job.body_html
        wordmark = _wordmark(job)
        if wordmark:
            body["attachments"] = [{
                "filename": "zerone-online-judge.png", "content": base64.b64encode(wordmark).decode("ascii"),
                "content_id": CID, "content_type": "image/png",
            }]
    base_url = settings.resend_api_url.rstrip("/").removesuffix("/emails")
    request = Request(
        base_url + "/emails", data=json.dumps(body).encode(), method="POST",
        headers={
            "Authorization": "Bearer " + settings.resend_api_key.get_secret_value(),
            "Content-Type": "application/json",
            "Idempotency-Key": f"zoj-mail/{job.sender}/{job.delivery_id}",
            "User-Agent": "zoj-ssomail/1",
        },
    )
    try:
        with HTTP.open(request, timeout=timeout) as response:
            value = json.loads(response.read(8192))
            if not isinstance(value, dict) or not value.get("id"):
                raise ValueError("Missing provider receipt")
    except HTTPError as error:
        try:
            if error.code == 409:
                try:
                    detail = json.loads(error.read(8192))
                except (ValueError, OSError):
                    detail = {}
                if isinstance(detail, dict) and detail.get("name") == "concurrent_idempotent_requests":
                    raise DeliveryFailure("resend_conflict_pending", retryable=True) from None
            retryable = error.code in {408, 425, 429} or 500 <= error.code < 600
            value = error.headers.get("Retry-After", "")
            retry_after = min(int(value), 3600) if value.isascii() and value.isdecimal() and len(value) <= 8 else 0
            raise DeliveryFailure(f"resend_http_{error.code}", retryable=retryable, retry_after=retry_after) from None
        finally:
            error.close()
    except (URLError, OSError, ValueError):
        raise DeliveryFailure("resend_connection_error", retryable=True) from None


def deliver(settings: Settings, job: MailJob, rate_limit: RateLimit | None = None):
    if settings.mail_provider == "resend" and rate_limit:
        rate_limit.wait()
    remaining = job.expires_at - int(time.time())
    if remaining <= 0:
        raise DeliveryFailure("expired", retryable=False)
    timeout = min(settings.smtp_timeout_seconds, remaining)
    if settings.mail_provider == "smtp":
        _send_smtp(settings, job, timeout)
    else:
        _send_resend(settings, job, timeout)


def process_next(settings: Settings, rate_limit: RateLimit | None = None) -> bool:
    """Take and settle one job without keeping a write lock during delivery."""
    with connect(settings.database_path, write=True) as db:
        lease_seconds = max(120, settings.smtp_timeout_seconds * 10 + 30)
        job = claim(db, now=int(time.time()), lease_seconds=lease_seconds, max_attempts=settings.mail_max_attempts)
    if job is None:
        return False
    failure = None
    try:
        deliver(settings, job, rate_limit)
    except DeliveryFailure as error:
        failure = error
    except Exception:
        # Provider exceptions can contain credentials, mail text or addresses.
        failure = DeliveryFailure("mail_internal_error", retryable=False)

    now = int(time.time())
    retry_at = None
    if failure and failure.retryable and job.attempts < settings.mail_max_attempts:
        backoff = min(300, 2 ** min(job.attempts, 8))
        retry_at = now + max(backoff, failure.retry_after)
    with connect(settings.database_path, write=True) as db:
        settled = settle(db, job, now=now, sent=failure is None, retry_at=retry_at)
    if settled and failure:
        will_retry = retry_at is not None and retry_at < job.expires_at
        LOGGER.warning(
            "%s sender=%s delivery_id=%s attempt=%s reason=%s",
            "retry" if will_retry else "failed", job.sender, job.delivery_id, job.attempts, failure.category,
        )
    return True


def _work(settings: Settings, stop: Event, rate_limit: RateLimit):
    while not stop.is_set():
        try:
            if process_next(settings, rate_limit):
                continue
        except sqlite3.Error:
            LOGGER.warning("Mail database operation failed")
        stop.wait(settings.mail_poll_seconds)


def run(settings: Settings, stop: Event):
    if not configured(settings):
        raise RuntimeError("Configure SMTP or Resend for shared mail delivery.")
    initialize(settings.database_path)
    rate_limit = RateLimit(settings.resend_rate_per_second, stop)
    with ThreadPoolExecutor(max_workers=settings.mail_concurrency) as pool:
        for _ in range(settings.mail_concurrency):
            pool.submit(_work, settings, stop, rate_limit)
        try:
            while not stop.is_set():
                try:
                    with connect(settings.database_path, write=True) as db:
                        now = int(time.time())
                        prune_receipts(db, now - settings.mail_receipt_ttl_seconds)
                        prune_account_activity(db, now)
                except sqlite3.Error:
                    LOGGER.warning("Mail and account activity cleanup failed")
                stop.wait(60)
        finally:
            stop.set()


def main():
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")
    stop = Event()
    signal.signal(signal.SIGTERM, lambda *_: stop.set())
    signal.signal(signal.SIGINT, lambda *_: stop.set())
    run(Settings(), stop)


if __name__ == "__main__":
    main()

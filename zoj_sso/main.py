from contextlib import asynccontextmanager
from html import escape
import hashlib
import hmac
import json
import mimetypes
import posixpath
import secrets
import sqlite3
import time
from pathlib import Path
from typing import Annotated, Literal
from urllib.parse import parse_qs, unquote, urlencode, urlsplit
from uuid import UUID, uuid4

from fastapi import FastAPI, Path as PathParameter, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from starlette.concurrency import run_in_threadpool
from webauthn.helpers.exceptions import WebAuthnException

from . import access, admin_identity, auth_mail, avatars, contact, inbox, login_security, mail, passkeys
from .credentials import (
    email_address,
    hash_password,
    normalize_handle,
    normalize_identifier,
    validate_new_handle,
    validate_password,
    verify_password,
)
from .directory import CredentialFilter, account_detail, list_accounts
from .resend_usage import mail_usage
from .settings import Settings
from .store import (
    SESSION_SELECT,
    account_data,
    clean_expired,
    connect,
    digest,
    initialize,
    is_canonical_master,
    record_account_activity,
    session_for_token,
)

COOKIE = "zoj_identity"
CONTACT_PATH = "/api/public/contact-inquiries"
STATIC = Path(__file__).parent / "static"
SIGNUP_PASSWORD_TTL_SECONDS = 600
HANDLE_CHANGE_INTERVAL_SECONDS = 30 * 24 * 60 * 60
AVATAR_EMOJIS = frozenset(
    emoji
    for category in json.loads((STATIC / "avatar-emoji.json").read_text(encoding="utf-8"))
    for emoji, _ in category["choices"]
)

# The slim runtime does not ship the system WOFF2 MIME mapping.
mimetypes.add_type("font/woff2", ".woff2")


class SsoError(Exception):
    def __init__(self, status: int, code: str, message: str, **details):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message
        self.details = details


def fail(status: int, code: str, message: str, **details):
    raise SsoError(status, code, message, **details)


def invalid_credentials():
    fail(401, "invalid_credentials", "로그인 정보가 올바르지 않거나 만료되었습니다.")


def additional_verification_required():
    fail(403, "additional_verification_required", "새로운 브라우저 또는 네트워크입니다. 이메일 인증이나 패스키로 확인해 주세요.")


def not_signed_in():
    fail(401, "authentication_required", "ZOJ 로그인이 필요합니다.")


def suspension_error(reason: str) -> dict:
    return {"code": "account_suspended", "message": "계정이 정지되었습니다.", "details": {"reason": reason}}


def handle_required():
    fail(401, "account_handle_required", "ZOJ 아이디를 등록해 주세요.")


def account_missing():
    fail(404, "account_not_found", "계정을 찾을 수 없습니다.")


def envelope(value):
    return {"data": value}


class Payload(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Destination(Payload):
    client: str | None = Field(default=None, max_length=20)
    next: str | None = Field(default=None, max_length=2048)


class Identifier(Destination):
    identifier: str = Field(min_length=1, max_length=254)


class PasswordLogin(Identifier):
    password: str = Field(min_length=1, max_length=128)


class OtpProof(Payload):
    challenge_id: str = Field(min_length=32, max_length=128)
    code: str = Field(pattern=r"^\d{6}$")


class LoginTransfer(Payload):
    transfer_id: str = Field(pattern=r"^[A-Za-z0-9_-]{43}$")


class PasswordProof(OtpProof):
    password: str = Field(min_length=8, max_length=128)


class SignupPassword(Payload):
    password: str = Field(min_length=8, max_length=128)


class PasskeyProof(Payload):
    challenge_id: str = Field(min_length=32, max_length=128)
    credential: dict


class PasskeyRegistration(PasskeyProof):
    name: str = Field(default="내 패스키", max_length=80)


class PasskeyName(Payload):
    name: str = Field(min_length=1, max_length=80)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if not value or any(ord(character) < 32 or ord(character) == 127 for character in value):
            raise ValueError("Invalid passkey name")
        return value


class SessionToken(Payload):
    session_token: str = Field(min_length=1, max_length=512)


class AuthorAccess(Payload):
    account_id: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")


class PublicProfiles(Payload):
    account_ids: list[Annotated[str, Field(min_length=1, max_length=128)]] = Field(min_length=1, max_length=101)


class UserDirectoryRequest(SessionToken):
    search: str = Field(default="", max_length=254)
    limit: int = Field(default=30, ge=1, le=100)
    offset: int = Field(default=0, ge=0, le=2**31 - 1)
    password: CredentialFilter = "all"
    passkey: CredentialFilter = "all"


class JudgeActorLookup(SessionToken):
    account_ids: list[UUID] = Field(default_factory=list, max_length=120)
    emails: list[Annotated[str, Field(max_length=254)]] = Field(default_factory=list, max_length=120)


Platform = Literal["home", "contest", "editor", "problems", "admin", "sso", "common"]


class AccessDirectoryRequest(SessionToken):
    platform: Platform | None = None
    outcome: Literal["attempt", "success", "access", "failed", "conflict", "verification", "logout"] | None = None
    operators_only: bool = False
    search: str = Field(default="", max_length=254)
    limit: int = Field(default=50, ge=1, le=100)
    before: int | None = Field(default=None, gt=0, le=2**63-1)


class MailDirectoryRequest(SessionToken):
    sender: mail.DeliverySender | None = None
    status: mail.DeliveryStatus | None = None
    limit: int = Field(default=30, ge=1, le=100)
    offset: int = Field(default=0, ge=0, le=2**31 - 1)


class MailLogRequest(MailDirectoryRequest):
    platform: Platform | None = None
    search: str = Field(default="", max_length=254)


class AdminConfirmed(SessionToken):
    confirm: Literal[True]

    @field_validator("confirm", mode="before")
    @classmethod
    def explicit_confirmation(cls, value):
        if value is not True:
            raise ValueError("Confirmation is required")
        return value


class AdminOperatorGrants(SessionToken):
    permissions: list[str] = Field(min_length=1, max_length=len(admin_identity.PERMISSIONS))


class AdminLookup(SessionToken):
    search: str = Field(default="", max_length=254)
    limit: int = Field(default=20, ge=1, le=50)


class AdminAccountUpdate(AdminConfirmed):
    email: EmailStr | None = None
    handle: str | None = Field(default=None, max_length=24)
    display_name: str | None = Field(default=None, max_length=120)
    avatar_emoji: str | None = Field(default=None, max_length=24)


class AdminHandleAvailability(SessionToken):
    handle: str = Field(max_length=24)


class AdminAccountSuspension(AdminConfirmed):
    reason: str = Field(min_length=1, max_length=500)

    @field_validator("reason")
    @classmethod
    def valid_reason(cls, reason: str) -> str:
        return checked_contact_text(reason, multiline=True)


class AdminMailCancellation(AdminConfirmed):
    sender: mail.DeliverySender


class AdminAuditDirectory(SessionToken):
    limit: int = Field(default=30, ge=1, le=100)
    offset: int = Field(default=0, ge=0, le=2**31 - 1)


def checked_contact_text(value: str, *, multiline: bool = False) -> str:
    value = value.strip()
    allowed_controls = "\t\r\n" if multiline else ""
    if not value or any((ord(char) < 32 or ord(char) == 127) and char not in allowed_controls for char in value):
        raise ValueError("Invalid contact text")
    return value


class ContactInquiryRequest(Payload):
    service: contact.ContactService
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr = Field(max_length=254)
    title: str = Field(min_length=1, max_length=255)
    message: str = Field(min_length=1, max_length=10000)

    @field_validator("name", "title")
    @classmethod
    def contact_line(cls, value: str) -> str:
        return checked_contact_text(value)

    @field_validator("message")
    @classmethod
    def contact_message(cls, value: str) -> str:
        return checked_contact_text(value, multiline=True)


class ContactInquiryDirectory(SessionToken):
    service: contact.ContactService | None = None
    limit: int = Field(default=100, ge=1, le=100)
    offset: int = Field(default=0, ge=0, le=2**31 - 1)


class ContactInquiryAnswer(SessionToken):
    answer_body: str = Field(min_length=1, max_length=10000)

    @field_validator("answer_body")
    @classmethod
    def contact_answer(cls, value: str) -> str:
        return checked_contact_text(value, multiline=True)


class ClientSession(SessionToken):
    issue_access_token: bool = False


class AccessToken(Payload):
    access_token: str = Field(min_length=1, max_length=512)


class Profile(Payload):
    handle: str | None = None
    display_name: str | None = Field(default=None, max_length=120)
    avatar_emoji: str | None = Field(default=None, max_length=24)


class ClientProfile(SessionToken, Profile):
    pass


class EmailLookup(Payload):
    email: str = Field(min_length=1, max_length=254)


class HandleLookup(Payload):
    handle: str = Field(min_length=1, max_length=24)


class AccountHandle(Payload):
    handle: str


DELIVERY_ID_PATTERN = r"^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$"
DeliveryId = Annotated[str, PathParameter(pattern=DELIVERY_ID_PATTERN)]


class MailSubmission(Payload):
    delivery_id: str = Field(pattern=DELIVERY_ID_PATTERN)
    recipient: EmailStr
    subject: str = Field(min_length=1, max_length=255)
    body_text: str = Field(max_length=262144)
    body_html: str | None = Field(default=None, max_length=262144)
    expires_at: int | None = Field(default=None, ge=0, le=2**63 - 1)

    @field_validator("subject")
    @classmethod
    def clean_subject(cls, value: str) -> str:
        if not value.strip() or any(ord(char) < 32 or ord(char) == 127 for char in value):
            raise ValueError("Invalid mail subject")
        return value


def safe_path(path: str | None) -> str:
    if not path or len(path) > 2048 or path[0] != "/":
        return "/"
    for candidate in (path, unquote(path)):
        if (
            candidate.startswith("//")
            or "\\" in candidate
            or any(ord(value) < 32 or ord(value) == 127 for value in candidate)
            or urlsplit(candidate).netloc
        ):
            return "/"
    return path


def browser_origin(settings: Settings, client: str | None) -> str | None:
    return settings.home_origin if client == "home" else settings.client_origins.get(client or "")


def client_for_destination(settings: Settings, target: str) -> str | None:
    return next((
        client for client, origin in {**settings.client_origins, "home": settings.home_origin}.items()
        if target.startswith(origin + "/")
    ), None)


def destination(settings: Settings, client: str | None, path: str | None) -> str:
    if not client:
        target = safe_path(path)
        return target if urlsplit(target).path == "/account" else "/account"
    origin = browser_origin(settings, client)
    if not origin:
        fail(400, "unknown_client", "등록되지 않은 서비스입니다.")
    target = safe_path(path)
    route = posixpath.normpath(unquote(urlsplit(target).path)).lower()
    if route.split("/", 2)[1] in {"login", "signup"}:
        target = "/"
    return origin + target


def browser_return(settings: Settings, client: str | None, target: str) -> tuple[str, str]:
    if client:
        return target, client
    # A signed-out account page returns through /login?next=/account?... .
    context = parse_qs(urlsplit(target).query, keep_blank_values=True)
    service = context.get("client", [""])[0]
    origin = browser_origin(settings, service)
    if not origin:
        return settings.home_origin + "/", "home"
    return origin + safe_path(context.get("next", [None])[0]), service


def auth_route(route: str, client: str | None, path: str | None) -> str:
    query = {key: value for key, value in (("client", client), ("next", path)) if value}
    return route + "?" + urlencode(query) if query else route


def registration_route(settings: Settings, target: str) -> str:
    for client, origin in {**settings.client_origins, "home": settings.home_origin}.items():
        if target.startswith(origin + "/"):
            return auth_route("/register-id", client, target[len(origin):])
    return auth_route("/register-id", None, destination(settings, None, target))


def auth_result(settings: Settings, account: sqlite3.Row, target: str):
    if not account["handle"]:
        return envelope({"next": registration_route(settings, target), "handle_required": True})
    return envelope({"next": target})


def rate_limit(db: sqlite3.Connection, key: str, count: int, window: int, now: int):
    limit = db.execute("SELECT count, window_until FROM rates WHERE key = ?", (key,)).fetchone()
    if limit and limit["window_until"] > now:
        if limit["count"] >= count:
            fail(429, "rate_limited", "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.")
        db.execute("UPDATE rates SET count = count + 1 WHERE key = ?", (key,))
    else:
        db.execute(
            "INSERT INTO rates(key, count, window_until) VALUES (?, 1, ?) "
            "ON CONFLICT(key) DO UPDATE SET count = 1, window_until = excluded.window_until",
            (key, now + window),
        )


def identity_from_identifier(db: sqlite3.Connection, identifier: str):
    try:
        column, value = normalize_identifier(identifier)
    except ValueError as error:
        fail(422, "invalid_identifier", str(error))
    account = db.execute(f"SELECT * FROM accounts WHERE {column} = ?", (value,)).fetchone()
    return (account["email"] if account else value if column == "email" else None), account


def create_session(
    db: sqlite3.Connection, settings: Settings, account_id: str, now: int,
    previous: str | None = None, *, action: str, client: str | None = None, new_signup: bool = False,
    environment: str | None = None,
):
    if previous:
        db.execute("DELETE FROM sessions WHERE token_hash = ?", (digest(previous),))
    session_id = uuid4().hex
    token = secrets.token_urlsafe(32)
    db.execute(
        "INSERT INTO sessions(session_id, account_id, token_hash, created_at, expires_at, auth_at, environment) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (session_id, account_id, digest(token), now, now + settings.session_ttl_seconds, now, environment),
    )
    if new_signup:
        db.execute(
            "INSERT INTO signup_password_enrollments(session_id, expires_at) VALUES (?, ?)",
            (session_id, now + SIGNUP_PASSWORD_TTL_SECONDS),
        )
    record_account_activity(db, account_id, action, now, client)
    return token


def revoke_session(
    db: sqlite3.Connection, token: str, now: int, *, client: str | None = None,
) -> bool:
    token_hash = digest(token)
    session = db.execute("SELECT account_id, expires_at FROM sessions WHERE token_hash = ?", (token_hash,)).fetchone()
    if session is None:
        return False
    db.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))
    if session["expires_at"] > now:
        record_account_activity(db, session["account_id"], "logout", now, client)
    return True


def set_auth_cookie(response: Response, settings: Settings, token: str):
    response.set_cookie(
        COOKIE, token, max_age=settings.session_ttl_seconds, httponly=True,
        secure=settings.env == "production", samesite="lax", domain=settings.cookie_domain, path="/",
    )


def clear_auth_cookie(response: Response, settings: Settings):
    response.delete_cookie(
        COOKIE, httponly=True, secure=settings.env == "production",
        samesite="lax", domain=settings.cookie_domain, path="/",
    )


def new_handle_or_error(value: str) -> str:
    try:
        return validate_new_handle(value)
    except ValueError as error:
        fail(422, "invalid_handle", str(error))


def handle_change_available_at(account: sqlite3.Row) -> int | None:
    changed_at = account["handle_changed_at"]
    return changed_at + HANDLE_CHANGE_INTERVAL_SECONDS if changed_at is not None else None


def require_handle_change_ready(account: sqlite3.Row, now: int):
    available_at = handle_change_available_at(account)
    if available_at is not None and available_at > now:
        fail(409, "handle_change_cooldown", "아이디는 마지막 변경일부터 30일이 지나면 변경할 수 있습니다.",
             handle_change_available_at=available_at)


def browser_account_data(db: sqlite3.Connection, account: sqlite3.Row, master_email: str,
                         avatar_origin: str = avatars.DEFAULT_ORIGIN):
    return {
        **account_data(account, master_email, avatar_origin=avatar_origin),
        "can_access_admin": admin_identity.can_access_admin(db, account, master_email),
        "avatar_emoji": account["avatar_emoji"],
        "handle_change_available_at": handle_change_available_at(account),
    }


def update_account(db: sqlite3.Connection, current: sqlite3.Row, changes: Profile):
    handle, name = current["handle"], current["display_name"]
    avatar = current["avatar_emoji"]
    if changes.handle is not None:
        if handle:
            if len(changes.handle) > 24 or changes.handle.strip().lower() != handle.lower():
                fail(409, "handle_already_set", "아이디 변경은 계정 설정에서 진행해 주세요.")
        else:
            handle = new_handle_or_error(changes.handle)
    if changes.display_name is not None:
        name = changes.display_name.strip()
        if not name or any(ord(char) < 32 for char in name):
            fail(422, "validation_error", "이름을 올바르게 입력해 주세요.")
    if "avatar_emoji" in changes.model_fields_set:
        avatar = changes.avatar_emoji
        if avatar is not None and avatar not in AVATAR_EMOJIS:
            fail(422, "invalid_avatar_emoji", "목록에서 이모지를 선택해 주세요.")
        avatars.clear_photo(db, current["account_id"])
    try:
        db.execute(
            "UPDATE accounts SET handle = ?, display_name = ?, avatar_emoji = ? WHERE account_id = ?",
            (handle, name, avatar, current["account_id"]),
        )
    except sqlite3.IntegrityError:
        fail(409, "handle_taken", "이미 사용 중인 아이디입니다.")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    master_email = settings.service_master_email
    signing_key = (
        settings.signing_key.get_secret_value().encode()
        if settings.signing_key else secrets.token_bytes(32)
    )
    header_service_origins = {settings.home_origin, *settings.client_origins.values()}
    header_origins = header_service_origins | {settings.public_origin}

    @asynccontextmanager
    async def lifespan(_app):
        initialize(settings.database_path)
        async with inbox.transport() as client:
            _app.state.inbox = client
            yield

    app = FastAPI(
        title="ZOJ SSO", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None
    )
    app.mount("/static", StaticFiles(directory=STATIC), name="static")

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        visit = getattr(request.state, "visit", None)
        event = access.AUTH_EVENTS.get(request.url.path) if request.method == "POST" else None
        if event or (visit and response.status_code < 400):
            await run_in_threadpool(
                access.record, settings.database_path, event or "service_access", response.status_code,
                visit or getattr(request.state, "access", {}), getattr(request.state, "access_reason", None),
                remote_address(request), request.headers.get("user-agent", ""),
            )
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        frame_ancestor = getattr(request.state, "sso_frame_ancestor", None)
        if not frame_ancestor or response.status_code != 200:
            frame_ancestor = "'none'"
            response.headers["X-Frame-Options"] = "DENY"
        if not request.url.path.startswith("/static/"):
            response.headers["Cache-Control"] = "private, no-store" if request.url.path == "/api/browser" else "no-store"
            if request.url.path.startswith("/api/public/avatars/") and response.status_code in {200, 304}:
                response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
            images = "; img-src 'self' blob:" if request.url.path == "/account" else ""
            response.headers["Content-Security-Policy"] = (
                f"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors {frame_ancestor}; form-action 'self'{images}"
            )
        if request.url.path == CONTACT_PATH or request.url.path in {
            "/static/avatar-emoji.json",
            "/static/zoj-shared/v14/zoj-login-modal.js",
            "/static/zoj-shared/v16/zoj-inbox.js",
            "/static/zoj-shared/v16/zoj-inbox.css",
            "/static/zoj-shared/v9/zoj-account-suspension.js", "/static/zoj-shared/v9/zoj-account-suspension.css",
            "/static/zoj-shared/v12/zoj-judge-reference.js",
            "/static/zoj-shared/v12/zoj-judge-reference.css",
            "/static/zoj-shared/v12/judge-reference.json",
        }:
            response.headers["Vary"] = "Origin"
            origin = request.headers.get("origin")
            if origin in header_origins:
                response.headers["Access-Control-Allow-Origin"] = origin
            if request.url.path.startswith("/static/zoj-shared/v12/"):
                response.headers["Cache-Control"] = "public, max-age=0, must-revalidate"
        return response

    @app.exception_handler(SsoError)
    def known_error(_request: Request, error: SsoError):
        _request.state.access_reason = error.code
        return JSONResponse(
            status_code=error.status, content={"error": {
                "code": error.code, "message": error.message, **error.details,
            }},
        )

    @app.exception_handler(RequestValidationError)
    def validation_error(_request: Request, _error: RequestValidationError):
        _request.state.access_reason = "validation_error"
        return JSONResponse(
            status_code=422, content={"error": {"code": "validation_error", "message": "입력값을 확인해 주세요."}}
        )

    def require_origin(request: Request):
        if request.headers.get("origin") != settings.public_origin:
            fail(403, "origin_denied", "허용되지 않은 요청입니다.")

    def allow_header_origin(request: Request, response: Response, *, required: bool = False):
        origin = request.headers.get("origin")
        if origin not in header_origins and (required or origin is not None):
            fail(403, "origin_denied", "허용되지 않은 요청입니다.")
        response.headers["Vary"] = "Origin"
        if origin in header_service_origins:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"

    def verify_client(request: Request, expected, *, error_code="client_unauthorized"):
        scheme, _, presented = request.headers.get("authorization", "").partition(" ")
        if not (expected and scheme.lower() == "bearer"
                and hmac.compare_digest(expected.get_secret_value().encode(), presented.encode())):
            fail(401, error_code, "등록된 서비스 인증이 필요합니다.")

    def require_client(client: str, request: Request):
        verify_client(request, settings.client_secrets.get(client) if client in settings.client_origins else None)

    def remote_address(request: Request):
        return request.client.host if request.client else "unknown"

    def otp_digest(challenge: str, code: str) -> str:
        return hmac.new(signing_key, f"otp:{challenge}:{code}".encode(), hashlib.sha256).hexdigest()

    def suspension_for_cookie(db: sqlite3.Connection, token: str, now: int):
        return admin_identity.suspended_reason(db, now, browser_hash=digest(token)) if token else None

    def require_valid_session(db: sqlite3.Connection, token: str, now: int):
        row = session_for_token(db, token, now)
        if not row:
            reason = suspension_for_cookie(db, token, now)
            if reason:
                raise SsoError(401, **suspension_error(reason))
            not_signed_in()
        return row

    def current_session(db: sqlite3.Connection, request: Request, now: int):
        return require_valid_session(db, request.cookies.get(COOKIE, ""), now)

    def operator_session_data(db, account, *, session=False):
        scopes = admin_identity.account_permissions(db, account, master_email) if account["handle"] else []
        return {**account_data(account, master_email, session=session, avatar_origin=settings.public_origin), "permissions": scopes, "can_access_admin": bool(scopes),
                "can_manage_operators": bool(scopes) and is_canonical_master(account, master_email),
                "membership_email": account["membership_email"] or account["email"]}

    def require_contact_origin(request: Request):
        if request.headers.get("origin") not in header_origins:
            fail(403, "origin_denied", "허용되지 않은 요청입니다.")

    @app.options(CONTACT_PATH, include_in_schema=False)
    def contact_preflight(request: Request):
        require_contact_origin(request)
        requested_headers = {
            header.strip().lower()
            for header in request.headers.get("access-control-request-headers", "").split(",")
            if header.strip()
        }
        if request.headers.get("access-control-request-method") != "POST" or requested_headers - {"content-type"}:
            fail(403, "origin_denied", "허용되지 않은 요청입니다.")
        return Response(status_code=204, headers={
            "Access-Control-Allow-Methods": "POST",
            "Access-Control-Allow-Headers": "Content-Type",
        })

    @app.post(CONTACT_PATH, status_code=201)
    def submit_contact(payload: ContactInquiryRequest, request: Request):
        require_contact_origin(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            clean_expired(db, now)
            rate_limit(db, f"contact-address:{digest(remote_address(request))}", 20, 600, now)
            rate_limit(db, f"contact-sender:{digest(payload.email.lower())}", 5, 600, now)
            inquiry_id = contact.create(db, settings, now=now, **payload.model_dump())
        return envelope({"contact_inquiry_id": inquiry_id})

    @app.get("/health")
    @app.get("/api/health")
    def health():
        try:
            with connect(settings.database_path) as db:
                db.execute("SELECT account_id FROM accounts LIMIT 1").fetchone()
        except sqlite3.Error:
            fail(503, "database_unavailable", "공통 계정 데이터베이스를 확인할 수 없습니다.")
        return envelope({"service": "zoj-sso", "status": "ok"})

    @app.get("/", include_in_schema=False)
    def home():
        return RedirectResponse("/account")

    @app.get("/login", include_in_schema=False)
    @app.get("/signup", include_in_schema=False)
    def login_page(request: Request, client: str | None = None, next: str | None = None):
        target = destination(settings, client, next)
        with connect(settings.database_path) as db:
            account = session_for_token(db, request.cookies.get(COOKIE, ""), int(time.time()))
        if account:
            return RedirectResponse(target if account["handle"] else registration_route(settings, target))
        return FileResponse(STATIC / "login.html")

    @app.get("/login/modal", include_in_schema=False)
    @app.get("/signup/modal", include_in_schema=False)
    def login_modal(request: Request, client: str | None = None, next: str | None = None):
        destination(settings, client, next)
        parent = browser_origin(settings, client)
        if not parent or any(len(request.query_params.getlist(k)) > 1 for k in ("client", "next")):
            fail(400, "unknown_client", "등록된 서비스와 복귀 경로를 확인해 주세요.")
        # Use the same form and authentication state machine as the standalone pages.
        # Let /api/browser resume a signed-in session at the top level, never in the frame.
        request.state.sso_frame_ancestor = parent
        page = (STATIC / "login.html").read_text(encoding="utf-8")
        return HTMLResponse(page.replace(
            '<body id="top">', f'<body id="top" class="login-modal" data-parent="{escape(parent)}">', 1,
        ))

    @app.get("/register-id", include_in_schema=False)
    def register_id_page(request: Request, client: str | None = None, next: str | None = None, embed: str | None = None):
        destination(settings, client, next)
        if embed == "1":
            parent = browser_origin(settings, client)
            if not parent:
                fail(400, "unknown_client", "등록되지 않은 서비스입니다.")
            request.state.sso_frame_ancestor = parent
            return FileResponse(STATIC / "register-id.html")
        with connect(settings.database_path) as db:
            account = session_for_token(db, request.cookies.get(COOKIE, ""), int(time.time()))
        if not account:
            return RedirectResponse(auth_route("/login", client, next))
        return FileResponse(STATIC / "register-id.html")

    @app.get("/account", include_in_schema=False)
    def account_page(request: Request, client: str | None = None, next: str | None = None):
        destination(settings, client, next)
        with connect(settings.database_path) as db:
            account = session_for_token(db, request.cookies.get(COOKIE, ""), int(time.time()))
        if account and not account["handle"]:
            target = "/account"
            if request.url.query:
                target += "?" + request.url.query
            return RedirectResponse(registration_route(settings, target))
        return FileResponse(STATIC / "account.html")

    @app.get("/support/contact", include_in_schema=False)
    def contact_page():
        return FileResponse(STATIC / "contact.html")

    @app.get("/api/browser")
    def browser_configuration(
        request: Request, client: str | None = None, next: str | None = None, resume: bool = False,
    ):
        target = destination(settings, client, next)
        return_to, return_client = browser_return(settings, client, target)
        data = {
            "next": target,
            "return_to": return_to,
            "client": client,
            "passkeys": bool(settings.passkey_rp_id),
        }
        if return_client == "contest":
            data["presentation_login_url"] = settings.client_origins["contest"] + "/login?reason=presentation"
        if resume:
            data["resume_to"] = None
            token = request.cookies.get(COOKIE)
            if token:
                with connect(settings.database_path) as db:
                    now = int(time.time())
                    account = session_for_token(db, token, now)
                    if not account and (reason := suspension_for_cookie(db, token, now)):
                        data.update(account_suspended=True, suspension_reason=reason)
                if account:
                    data["resume_to"] = target if account["handle"] else registration_route(settings, target)
        return envelope(data)

    @app.get("/api/header-session")
    def header_session(request: Request, response: Response):
        allow_header_origin(request, response)
        token = request.cookies.get(COOKIE)
        if not token:
            return envelope({"signed_in": False})
        with connect(settings.database_path) as db:
            now = int(time.time())
            account = session_for_token(db, token, now)
            if not account:
                reason = suspension_for_cookie(db, token, now)
                return envelope({"signed_in": False, **(
                    {"account_suspended": True, "suspension_reason": reason} if reason else {}
                )})
            if account and not account["handle"]:
                linked = db.execute(
                    "SELECT 1 FROM client_sessions WHERE session_id = ? LIMIT 1", (account["session_id"],),
                ).fetchone()
                if not linked:
                    return envelope({"signed_in": False, "handle_required": True})
            origin = request.headers.get("origin")
            # The Home reverse proxy deliberately strips Origin and all client headers.
            platform = client_for_destination(settings, origin + "/") if origin else "home"
            access.visit(db, request, account, platform or "sso", browser=bool(origin))
            result = {"signed_in": True, "account": {
                "account_id": account["account_id"], "email": account["email"],
                **avatars.public_profile(account, settings.public_origin),
            }}
            permissions = operator_session_data(db, account)
            result.update({key: permissions[key] for key in ("permissions", "can_access_admin", "can_manage_operators")})
            if not account["handle"]:
                result["handle_required"] = True
        return envelope(result)

    def inbox_account(request):
        token = request.cookies.get(COOKIE)
        if not token:
            return None
        with connect(settings.database_path) as db:
            return session_for_token(db, token, int(time.time()))

    @app.get("/api/account/practice")
    async def practice_stats(request: Request, response: Response):
        allow_header_origin(request, response)
        account = await run_in_threadpool(inbox_account, request)
        if not account:
            not_signed_in()
        data = await inbox.fetch(app.state.inbox, settings, account, "problems", action="stats")
        if data is None:
            fail(503, "stats_unavailable", "문제집 전적을 불러오지 못했습니다.")
        return envelope({**data, "account_id": account["account_id"], "email": account["email"]})

    @app.get("/api/inbox")
    async def notifications(request: Request, response: Response, problems: int = Query(0, ge=0, le=10**9),
                            editor: int = Query(0, ge=0, le=10**9), contest: int = Query(0, ge=0, le=10**9)):
        allow_header_origin(request, response)
        account = await run_in_threadpool(inbox_account, request)
        if not account:
            return envelope({"signed_in": False})
        return envelope(await inbox.listing(app.state.inbox, settings, account,
                                             {"problems": problems, "contest": contest, "editor": editor}))

    @app.post("/api/inbox")
    async def change_notification(payload: inbox.Change, request: Request, response: Response):
        allow_header_origin(request, response, required=True)
        account = await run_in_threadpool(inbox_account, request)
        if not account or account["account_id"] != payload.account_id:
            return envelope({"signed_in": False})
        if (payload.action == "read-all") == bool(payload.notification_id):
            fail(422, "invalid_notification", "알림을 확인해 주세요.")
        data = await inbox.fetch(app.state.inbox, settings, account, payload.source, action=payload.action,
                                 notification_id=payload.notification_id)
        return envelope({"signed_in": True, "ok": data is not None})

    @app.options("/api/inbox", include_in_schema=False)
    @app.options("/api/header-session", include_in_schema=False)
    @app.options("/api/header-session/logout", include_in_schema=False)
    def header_preflight(request: Request):
        response = Response(status_code=204)
        allow_header_origin(request, response, required=True)
        method = "GET" if request.url.path == "/api/header-session" else "POST"
        requested_headers = {
            header.strip().lower()
            for header in request.headers.get("access-control-request-headers", "").split(",")
            if header.strip()
        }
        if request.headers.get("access-control-request-method") != method or requested_headers - {"content-type"}:
            fail(403, "origin_denied", "허용되지 않은 요청입니다.")
        response.headers["Vary"] = "Origin, Access-Control-Request-Method, Access-Control-Request-Headers"
        response.headers["Access-Control-Allow-Methods"] = method
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        return response

    def request_otp(request: Request, *, identifier: str | None, target: str, purpose: str):
        require_origin(request)
        now = int(time.time())
        challenge = secrets.token_urlsafe(24)
        code = f"{secrets.randbelow(1_000_000):06d}"
        session_id = None
        if not settings.allow_demo_otp and not mail.configured(settings):
            fail(503, "mail_unavailable", "인증 메일 전송이 아직 설정되지 않았습니다.")
        expires_at = now + settings.otp_ttl_seconds
        with connect(settings.database_path, write=True) as db:
            clean_expired(db, now)
            if purpose == "password":
                row = current_session(db, request, now)
                email = row["email"]
                session_id = row["session_id"]
            else:
                email, account = identity_from_identifier(db, identifier or "")
                if email and not account and admin_identity.alias_account_id(db, email):
                    fail(409, "email_in_use", "이 이메일로 로그인하거나 새 계정을 만들 수 없습니다.")
            rate_limit(db, f"otp-address:{digest(remote_address(request))}", settings.auth_requests_per_address, 600, now)
            rate_limit(db, f"otp-account:{digest(email or (identifier or '').lower())}", 5, 600, now)
            db.execute(
                "INSERT INTO otp_challenges(challenge_hash,email,code_hash,destination,purpose,session_id,expires_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                (digest(challenge), email, otp_digest(challenge, code), target, purpose, session_id, expires_at),
            )
            if email and not settings.allow_demo_otp:
                content = auth_mail.verification_email(code=code, ttl_seconds=settings.otp_ttl_seconds, purpose=purpose)
                mail.enqueue(
                    db, sender="sso", delivery_id=uuid4().hex, recipient=email,
                    subject=content.subject, body_text=content.body_text, body_html=content.body_html,
                    expires_at=expires_at, priority=100, source_platform=client_for_destination(settings, target),
                )
        return envelope({
            "challenge_id": challenge,
            "expires_in": settings.otp_ttl_seconds,
            **({"demo_code": code} if settings.allow_demo_otp and email else {}),
        })

    @app.post("/api/auth/login-options")
    def login_options(payload: Identifier, request: Request):
        require_origin(request)
        target = destination(settings, payload.client, payload.next)
        access.identify(request, client_for_destination(settings, target), identifier=payload.identifier)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            rate_limit(db, f"login-options-address:{digest(remote_address(request))}",
                       settings.auth_requests_per_address, 600, now)
            email, account = identity_from_identifier(db, payload.identifier)
            rate_limit(db, f"login-options-account:{digest(email or payload.identifier.strip().lower())}", 20, 300, now)
            alias = not account and email and admin_identity.alias_account_id(db, email)

        if email and email.endswith("@score.zoj.kr"):
            fail(422, "presentation_login_required", "프레젠테이션 계정은 대회 서비스의 전용 로그인 화면을 이용해 주세요.")
        if account is not None:
            return envelope({"method": "password" if account["password_hash"] else "otp"})
        if alias:
            fail(409, "email_in_use", "이 이메일로 로그인하거나 새 계정을 만들 수 없습니다.")
        if email:
            return envelope({"method": "signup"})
        fail(404, "unknown_identifier", "등록된 아이디를 찾지 못했습니다. 가입하려면 이메일을 입력해 주세요.")

    @app.post("/api/auth/otp/request")
    def request_login_otp(payload: Identifier, request: Request):
        target = destination(settings, payload.client, payload.next)
        access.identify(request, client_for_destination(settings, target), identifier=payload.identifier)
        return request_otp(request, identifier=payload.identifier, target=target, purpose="login")

    @app.post("/api/account/password/request")
    def request_password_otp(request: Request):
        return request_otp(request, identifier=None, target="/account", purpose="password")

    def match_otp(db: sqlite3.Connection, payload: OtpProof, now: int, purpose: str, request=None):
        row = db.execute(
            "SELECT * FROM otp_challenges WHERE challenge_hash = ? AND purpose = ? AND expires_at > ?",
            (digest(payload.challenge_id), purpose, now),
        ).fetchone()
        if row and request:
            access.identify(request, client_for_destination(settings, row["destination"]), identifier=row["email"])
        if not row or row["attempts"] >= 5:
            return None
        matches = hmac.compare_digest(row["code_hash"], otp_digest(payload.challenge_id, payload.code))
        if matches and row["email"]:
            return row
        db.execute("UPDATE otp_challenges SET attempts = attempts + 1 WHERE challenge_hash = ?", (row["challenge_hash"],))
        return None

    def login_network(request: Request):
        return login_security.address_hash(signing_key, remote_address(request))

    def finish_login(db, request, response, account, target, action, now, *, replacing=False, new_signup=False):
        account_id = account["account_id"]
        access.identify(request, client_for_destination(settings, target), account=account)
        device = login_security.read_device(request, settings) or secrets.token_urlsafe(32)
        network = login_network(request)
        recognized = login_security.known_environment(db, account_id, device, network, now)
        if action == "password_login" and not recognized:
            additional_verification_required()
        if account["suspended_at"] is not None:
            request.state.access_reason = "account_suspended"
            return JSONResponse(status_code=401, content={"error": suspension_error(account["suspension_reason"])})

        previous = request.cookies.get(COOKIE)
        if replacing:
            db.execute("DELETE FROM sessions WHERE account_id = ?", (account_id,))
        else:
            active = login_security.active_sessions(db, account_id, now)
            previous_hash = digest(previous) if previous else None
            other = [session for session in active if session["token_hash"] != previous_hash]
            if other:
                transfer = login_security.prepare_transfer(db, account_id, device, network, target, action, active, now)
                login_security.write_device(response, settings, device)
                request.state.access_reason = "session_conflict"
                response.status_code = 409
                return {"error": {
                    "code": "session_conflict",
                    "message": "이미 다른 브라우저 또는 기기에서 로그인 중입니다.",
                    "details": {
                        "transfer_id": transfer, "expires_in": login_security.TRANSFER_SECONDS,
                        "active_session_count": len(other),
                        "sessions": [{"environment": s["environment"], "auth_at": s["auth_at"]}
                                     for s in sorted(other, key=lambda s: s["auth_at"], reverse=True)[:5]],
                    },
                }}

        environment = login_security.environment_label(request.headers.get("user-agent", ""))
        token = create_session(
            db, settings, account_id, now, previous, action=action,
            client=client_for_destination(settings, target), new_signup=new_signup, environment=environment,
        )
        db.execute("DELETE FROM login_transfers WHERE account_id = ?", (account_id,))
        login_security.remember_environment(db, account_id, device, network, now)
        if not recognized and not new_signup and mail.configured(settings):
            content = auth_mail.new_login_email(
                occurred_at=now, environment=environment, account_url=settings.public_origin + "/account",
            )
            mail.enqueue(
                db, sender="sso", delivery_id=uuid4().hex, recipient=account["email"],
                subject=content.subject, body_text=content.body_text, body_html=content.body_html,
                source_platform=client_for_destination(settings, target),
            )
        set_auth_cookie(response, settings, token)
        login_security.write_device(response, settings, device)
        return auth_result(settings, account, target)

    @app.post("/api/auth/session/replace")
    def replace_session(payload: LoginTransfer, request: Request, response: Response):
        require_origin(request)
        device = login_security.read_device(request, settings)
        if not device:
            invalid_credentials()
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            transfer = db.execute(
                "SELECT * FROM login_transfers WHERE transfer_hash = ? AND device_hash = ? AND expires_at > ?",
                (digest(payload.transfer_id), digest(device), now),
            ).fetchone()
            if not transfer:
                invalid_credentials()
            # A verified passkey or OTP plus the same browser and one-time
            # proof are sufficient even when the browser's egress IP rotates.
            access.identify(request, client_for_destination(settings, transfer["destination"]),
                            account_id=transfer["account_id"])
            if transfer["action"] == "password_login" and transfer["address_hash"] != login_network(request):
                additional_verification_required()
            if transfer["action"] not in {"otp_login", "passkey_login", "password_login"}:
                invalid_credentials()
            active = login_security.active_sessions(db, transfer["account_id"], now)
            if active and not hmac.compare_digest(transfer["session_snapshot"], login_security.session_snapshot(active)):
                invalid_credentials()
            account = db.execute("SELECT * FROM accounts WHERE account_id = ?", (transfer["account_id"],)).fetchone()
            if not account:
                invalid_credentials()
            return finish_login(
                db, request, response, account, transfer["destination"], transfer["action"], now, replacing=True,
            )

    @app.post("/api/auth/otp/verify")
    def verify_login_otp(payload: OtpProof, request: Request, response: Response):
        require_origin(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            rate_limit(db, f"otp-verify:{digest(remote_address(request))}", settings.auth_requests_per_address, 600, now)
            row = match_otp(db, payload, now, "login", request)
            if row:
                db.execute("DELETE FROM otp_challenges WHERE challenge_hash = ?", (row["challenge_hash"],))
                email = row["email"]
                if admin_identity.alias_account_id(db, email):
                    return JSONResponse(status_code=401, content={"error": {
                        "code": "invalid_credentials", "message": "로그인 정보가 올바르지 않거나 만료되었습니다.",
                    }})
                created = db.execute(
                    "INSERT INTO accounts(account_id, email, display_name, created_at) VALUES (?, ?, ?, ?) "
                    "ON CONFLICT(email) DO NOTHING",
                    (str(uuid4()), email, email.split("@", 1)[0][:120], now),
                ).rowcount
                account = db.execute("SELECT * FROM accounts WHERE email = ?", (email,)).fetchone()
                return finish_login(
                    db, request, response, account, row["destination"], "otp_login", now, new_signup=bool(created),
                )
        invalid_credentials()

    @app.post("/api/auth/password")
    def login_password(payload: PasswordLogin, request: Request, response: Response):
        require_origin(request)
        target = destination(settings, payload.client, payload.next)
        access.identify(request, client_for_destination(settings, target), identifier=payload.identifier)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            clean_expired(db, now)
            email, account = identity_from_identifier(db, payload.identifier)
            rate_limit(db, f"password-address:{digest(remote_address(request))}", settings.auth_requests_per_address, 600, now)
            rate_limit(db, f"password-account:{digest(email or payload.identifier.lower())}", 8, 600, now)
        encoded = account["password_hash"] if account else None
        if not verify_password(payload.password, encoded):
            invalid_credentials()
        with connect(settings.database_path, write=True) as db:
            current = db.execute(
                "SELECT * FROM accounts WHERE account_id = ?", (account["account_id"],),
            ).fetchone()
            if not current or current["password_hash"] != encoded:
                invalid_credentials()
            return finish_login(db, request, response, current, target, "password_login", int(time.time()))

    @app.post("/api/account/password/verify")
    def change_password(payload: PasswordProof, request: Request, response: Response):
        require_origin(request)
        try:
            validate_password(payload.password)
        except ValueError as error:
            fail(422, "validation_error", str(error))
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            account = current_session(db, request, now)
            rate_limit(db, f"otp-verify:{digest(remote_address(request))}", settings.auth_requests_per_address, 600, now)
            row = match_otp(db, payload, now, "password")
            if row and row["session_id"] == account["session_id"] and row["email"] == account["email"]:
                db.execute("DELETE FROM otp_challenges WHERE challenge_hash = ?", (row["challenge_hash"],))
            else:
                row = None
        if not row:
            invalid_credentials()
        encoded = hash_password(payload.password)
        with connect(settings.database_path, write=True) as db:
            current = current_session(db, request, now)
            if current["session_id"] != account["session_id"]:
                invalid_credentials()
            db.execute("UPDATE accounts SET password_hash = ? WHERE account_id = ?", (encoded, account["account_id"]))
            db.execute("DELETE FROM sessions WHERE account_id = ?", (account["account_id"],))
            db.execute("DELETE FROM trusted_login_environments WHERE account_id = ?", (account["account_id"],))
            db.execute("DELETE FROM login_transfers WHERE account_id = ?", (account["account_id"],))
            token = create_session(db, settings, account["account_id"], now, action="password_changed")
        set_auth_cookie(response, settings, token)
        return envelope({"saved": True})

    @app.get("/api/account")
    def browser_account(request: Request):
        with connect(settings.database_path) as db:
            row = current_session(db, request, int(time.time()))
            access.visit(db, request, row, "sso", browser=True)
            return envelope(browser_account_data(db, row, master_email, settings.public_origin))

    @app.post("/api/account/handle-availability")
    def browser_check_handle(payload: AccountHandle, request: Request):
        require_origin(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            account = current_session(db, request, now)
            handle = new_handle_or_error(payload.handle)
            rate_limit(db, f"handle-check:{account['account_id']}", 40, 60, now)
            taken = db.execute("SELECT 1 FROM accounts WHERE handle = ?", (handle,)).fetchone()
            return envelope({"available": taken is None})

    @app.put("/api/account/handle")
    def browser_change_handle(payload: AccountHandle, request: Request):
        require_origin(request)
        with connect(settings.database_path, write=True) as db:
            now = int(time.time())
            account = current_session(db, request, now)
            if not account["handle"]:
                handle_required()
            handle = new_handle_or_error(payload.handle)
            if handle == account["handle"].lower():
                fail(409, "handle_unchanged", "현재 아이디와 다른 값을 입력해 주세요.")
            require_handle_change_ready(account, now)
            try:
                db.execute(
                    "UPDATE accounts SET handle = ?, handle_changed_at = ? WHERE account_id = ?",
                    (handle, now, account["account_id"]),
                )
            except sqlite3.IntegrityError:
                fail(409, "handle_taken", "이미 사용 중인 아이디입니다.")
            return envelope(browser_account_data(db, current_session(db, request, now), master_email, settings.public_origin))

    @app.put("/api/account/profile")
    def browser_update_profile(payload: Profile, request: Request):
        require_origin(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            row = current_session(db, request, now)
            update_account(db, row, payload)
            return envelope(browser_account_data(db, current_session(db, request, now), master_email, settings.public_origin))

    @app.put("/api/account/avatar")
    async def browser_upload_avatar(request: Request):
        require_origin(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            account = current_session(db, request, now)
            rate_limit(db, f"avatar:{account['account_id']}", 6, 60, now)
        content_type = request.headers.get("content-type", "").partition(";")[0].strip().lower()
        if content_type not in avatars.FORMATS:
            fail(415, "unsupported_avatar_type", "JPG, PNG, WebP 사진을 선택해 주세요.")
        declared_size = request.headers.get("content-length")
        if declared_size is not None and (not declared_size.isdecimal() or int(declared_size) > avatars.MAX_UPLOAD_BYTES):
            fail(413, "avatar_file_size", "10MB 이하의 사진을 선택해 주세요.")
        content = bytearray()
        async for chunk in request.stream():
            if len(content) + len(chunk) > avatars.MAX_UPLOAD_BYTES:
                fail(413, "avatar_file_size", "10MB 이하의 사진을 선택해 주세요.")
            content.extend(chunk)
        try:
            image = await run_in_threadpool(avatars.prepare_photo, bytes(content), content_type)
        except avatars.AvatarError as error:
            fail(error.status, error.code, error.message)
        # A logout or suspension while a large image was decoded must invalidate the save.
        with connect(settings.database_path, write=True) as db:
            now = int(time.time())
            account = current_session(db, request, now)
            avatars.save_photo(db, account["account_id"], image, now)
            return envelope(browser_account_data(db, current_session(db, request, now), master_email, settings.public_origin))

    @app.api_route("/api/public/avatars/{account_id}/{version}.webp", methods=["GET", "HEAD"])
    def public_avatar(
        account_id: Annotated[str, PathParameter(min_length=1, max_length=128)],
        version: Annotated[str, PathParameter(pattern=r"^[a-f0-9]{64}$")], request: Request,
    ):
        with connect(settings.database_path) as db:
            photo = db.execute("SELECT image FROM account_avatars WHERE account_id = ? AND version = ?", (account_id, version)).fetchone()
        if photo is None:
            fail(404, "avatar_not_found", "프로필 사진을 찾을 수 없습니다.")
        tag = f'"{version}"'
        headers = {"ETag": tag, "Cross-Origin-Resource-Policy": "cross-origin"}
        if tag in (value.strip() for value in request.headers.get("if-none-match", "").split(",")):
            return Response(status_code=304, headers=headers)
        if request.method == "HEAD":
            return Response(headers={**headers, "Content-Length": str(len(photo["image"]))}, media_type="image/webp")
        return Response(content=photo["image"], media_type="image/webp", headers=headers)

    def active_signup(db: sqlite3.Connection, account: sqlite3.Row, now: int) -> bool:
        return bool(db.execute(
            "SELECT 1 FROM signup_password_enrollments WHERE session_id = ? AND expires_at > ?",
            (account["session_id"], now),
        ).fetchone())

    @app.get("/api/account/onboarding")
    def onboarding_status(request: Request):
        now = int(time.time())
        with connect(settings.database_path) as db:
            account = current_session(db, request, now)
            signup = active_signup(db, account, now)
        return envelope({
            "new_account": signup,
            "password_available": signup and bool(account["handle"]) and not account["password_hash"],
        })

    def require_signup_password(db: sqlite3.Connection, request: Request):
        now = int(time.time())
        account = current_session(db, request, now)
        if not account["handle"]:
            handle_required()
        if account["password_hash"] or not active_signup(db, account, now):
            fail(409, "signup_password_unavailable", "계정 설정에서 이메일 인증 후 비밀번호를 설정해 주세요.")
        return account

    @app.put("/api/account/onboarding/password")
    def set_signup_password(payload: SignupPassword, request: Request):
        require_origin(request)
        try:
            validate_password(payload.password)
        except ValueError as error:
            fail(422, "validation_error", str(error))
        with connect(settings.database_path) as db:
            require_signup_password(db, request)
        encoded = hash_password(payload.password)
        with connect(settings.database_path, write=True) as db:
            account = require_signup_password(db, request)
            db.execute("UPDATE accounts SET password_hash = ? WHERE account_id = ?", (encoded, account["account_id"]))
            db.execute("DELETE FROM signup_password_enrollments WHERE session_id = ?", (account["session_id"],))
            record_account_activity(db, account["account_id"], "password_set", int(time.time()))
        return envelope({"saved": True})

    def revoke_browser_session(request: Request, response: Response):
        client = client_for_destination(settings, request.headers.get("origin", "") + "/")
        with connect(settings.database_path, write=True) as db:
            revoke_session(db, request.cookies.get(COOKIE, ""), int(time.time()), client=client)
        clear_auth_cookie(response, settings)
        return envelope({"revoked": True})

    @app.post("/api/account/logout")
    def browser_logout(request: Request, response: Response):
        require_origin(request)
        return revoke_browser_session(request, response)

    @app.post("/api/header-session/logout")
    def header_logout(request: Request, response: Response):
        allow_header_origin(request, response, required=True)
        return revoke_browser_session(request, response)

    def registered_operator(db: sqlite3.Connection, token: str, now: int, *permissions: str) -> sqlite3.Row:
        account = require_valid_session(db, token, now)
        scopes = admin_identity.account_permissions(db, account, master_email)
        if not scopes:
            fail(403, "service_master_required", "서비스 운영 권한이 필요합니다.")
        if not account["handle"]:
            not_signed_in()
        if permissions and not any(permission in scopes for permission in permissions):
            fail(403, "service_permission_required", "이 작업을 수행할 서비스 운영 권한이 없습니다.")
        return account

    def master_operator(db: sqlite3.Connection, token: str, now: int) -> sqlite3.Row:
        actor = registered_operator(db, token, now)
        if not is_canonical_master(actor, master_email):
            fail(403, "service_master_required", "서비스 마스터만 운영자 권한을 관리할 수 있습니다.")
        return actor

    def administrator_identity(request: Request):
        verify_client(request, settings.admin_client_secret, error_code="admin_client_unauthorized")

    def existing_account(db: sqlite3.Connection, account_id: str):
        account = db.execute("SELECT * FROM accounts WHERE account_id = ?", (account_id,)).fetchone()
        if account is None:
            account_missing()
        return account

    def editable_account(db: sqlite3.Connection, account_id: str):
        account = existing_account(db, account_id)
        if account["email"].lower() == master_email:
            fail(403, "service_master_immutable", "서비스 마스터 계정은 이 화면에서 변경할 수 없습니다.")
        return account

    def changed_account(db: sqlite3.Connection, account_id: str) -> dict:
        account = existing_account(db, account_id)
        return {**{key: account[key] for key in (
            "account_id", "email", "display_name", "handle", "avatar_emoji", "suspended_at", "suspension_reason",
        )}, "avatar_url": avatars.avatar_url(account, settings.public_origin),
                "suspended": account["suspended_at"] is not None, "is_service_master": is_canonical_master(account, master_email),
                "can_access_admin": admin_identity.can_access_admin(db, account, master_email)}

    AccountId = Annotated[str, PathParameter(min_length=1, max_length=128)]

    @app.post("/api/internal/admin/permissions")
    def admin_permissions(payload: SessionToken, request: Request):
        administrator_identity(request)
        with connect(settings.database_path) as db:
            registered_operator(db, payload.session_token, int(time.time()))
            return envelope({"permissions": admin_identity.PERMISSION_CATALOG})

    @app.post("/api/internal/admin/operators")
    def admin_operators(payload: SessionToken, request: Request):
        administrator_identity(request)
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            master_operator(db, payload.session_token, int(time.time()))
            return envelope(admin_identity.list_operators(db, master_email, settings.public_origin))

    @app.post("/api/internal/admin/operators/{account_id}/set")
    def admin_set_operator(account_id: AccountId, payload: AdminOperatorGrants, request: Request):
        administrator_identity(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            actor = master_operator(db, payload.session_token, now)
            subject = editable_account(db, account_id)
            scopes = set(payload.permissions)
            if scopes - admin_identity.PERMISSIONS:
                fail(422, "unknown_permission", "등록할 수 없는 운영 권한이 있습니다.")
            if scopes != set(admin_identity.grants(db, account_id)):
                admin_identity.set_grants(db, account_id, scopes)
                admin_identity.record_admin_change(db, actor["account_id"], account_id, "operator.permissions.set",
                                                   now, permissions=sorted(scopes))
            return envelope(admin_identity.operator(db, subject, master_email, settings.public_origin))

    @app.post("/api/internal/admin/operators/{account_id}/remove")
    def admin_remove_operator(account_id: AccountId, payload: SessionToken, request: Request):
        administrator_identity(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            actor = master_operator(db, payload.session_token, now)
            editable_account(db, account_id)
            if admin_identity.grants(db, account_id):
                admin_identity.set_grants(db, account_id, set())
                admin_identity.record_admin_change(db, actor["account_id"], account_id, "operator.permissions.remove", now)
            return envelope({"account_id": account_id, "removed": True})

    @app.post("/api/internal/admin/users")
    def admin_users(payload: UserDirectoryRequest, request: Request):
        verify_client(request, settings.admin_client_secret, error_code="admin_client_unauthorized")
        now = int(time.time())
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, now, "users.view")
            return envelope(list_accounts(
                db, now=now, search=payload.search, limit=payload.limit, offset=payload.offset,
                password=payload.password, passkey=payload.passkey, master_email=master_email,
                avatar_origin=settings.public_origin,
            ))

    @app.post("/api/internal/admin/users/lookup")
    def admin_user_lookup(payload: AdminLookup, request: Request):
        administrator_identity(request)
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, int(time.time()), *admin_identity.ACCOUNT_LOOKUP_PERMISSIONS)
            return envelope(admin_identity.lookup_accounts(db, payload.search, payload.limit, master_email, settings.public_origin))

    @app.post("/api/internal/admin/users/{account_id}")
    def admin_user(
        account_id: Annotated[str, PathParameter(min_length=1, max_length=128)],
        payload: SessionToken, request: Request,
    ):
        verify_client(request, settings.admin_client_secret, error_code="admin_client_unauthorized")
        now = int(time.time())
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, now, "users.view")
            account = account_detail(db, account_id, now, master_email, avatar_origin=settings.public_origin)
            if account is None:
                account_missing()
            return envelope(account)

    @app.post("/api/internal/admin/users/{account_id}/handle-availability")
    def admin_handle_availability(account_id: AccountId, payload: AdminHandleAvailability, request: Request):
        administrator_identity(request)
        now = int(time.time())
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, now, "users.update")
            account = editable_account(db, account_id)
            handle = new_handle_or_error(payload.handle)
            available_at = handle_change_available_at(account)
            taken = db.execute("SELECT 1 FROM accounts WHERE handle = ? AND account_id != ?", (handle, account_id)).fetchone()
            return envelope({"handle": handle, "available": not taken and (available_at or 0) <= now,
                             "handle_change_available_at": available_at})

    @app.post("/api/internal/admin/users/{account_id}/update")
    def admin_update_user(account_id: AccountId, payload: AdminAccountUpdate, request: Request):
        administrator_identity(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            actor = registered_operator(db, payload.session_token, now, "users.update")
            account = editable_account(db, account_id)
            changes = {}
            if payload.handle is not None:
                handle = new_handle_or_error(payload.handle)
                if handle != account["handle"]:
                    if account["handle"]:
                        require_handle_change_ready(account, now)
                        changes["handle_changed_at"] = now
                    changes["handle"] = handle
            if payload.display_name is not None:
                try:
                    name = checked_contact_text(payload.display_name)
                except ValueError:
                    fail(422, "validation_error", "이름을 올바르게 입력해 주세요.")
                if name != account["display_name"]:
                    changes["display_name"] = name
            if "avatar_emoji" in payload.model_fields_set:
                if payload.avatar_emoji is not None and payload.avatar_emoji not in AVATAR_EMOJIS:
                    fail(422, "invalid_avatar_emoji", "목록에서 이모지를 선택해 주세요.")
                changes["avatar_emoji"] = payload.avatar_emoji
                avatars.clear_photo(db, account_id)
            if changes:
                try:
                    fields = ", ".join(f"{key} = ?" for key in changes)
                    db.execute(f"UPDATE accounts SET {fields} WHERE account_id = ?", (*changes.values(), account_id))
                except sqlite3.IntegrityError:
                    fail(409, "handle_taken", "이미 사용 중인 아이디입니다.")
            if payload.email is not None and (email := payload.email.lower()) != account["email"]:
                if email.endswith(("@score.zoj.kr", "@local.zoj")) or email == master_email:
                    fail(422, "invalid_email", "이 이메일은 계정에 등록할 수 없습니다.")
                # Changing a privileged account's login target would confer its privileges to the new address.
                if not is_canonical_master(actor, master_email) and admin_identity.grants(db, account_id):
                    fail(403, "operator_email_master_required", "서비스 운영자의 로그인 이메일은 서비스 마스터만 변경할 수 있습니다.")
                alias = admin_identity.alias_account_id(db, email)
                if (alias and alias != account_id) or db.execute("SELECT 1 FROM accounts WHERE email = ?", (email,)).fetchone():
                    fail(409, "email_in_use", "이미 사용 중인 이메일입니다.")
                admin_identity.change_email(db, account, email, now)
                changes["email"] = email
            if changes:
                admin_identity.record_admin_change(db, actor["account_id"], account_id, "account.update", now, fields=sorted(changes))
            result = changed_account(db, account_id)
            if "users.view" not in admin_identity.account_permissions(db, actor, master_email):
                result.pop("suspension_reason")
            return envelope(result)

    @app.post("/api/internal/admin/users/{account_id}/suspend")
    def admin_suspend_user(account_id: AccountId, payload: AdminAccountSuspension, request: Request):
        administrator_identity(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            actor = registered_operator(db, payload.session_token, now, "users.suspend")
            target = editable_account(db, account_id)
            if target["suspended_at"] is not None:
                if target["suspension_reason"] != payload.reason:
                    fail(409, "already_suspended", "이미 정지된 계정입니다.")
            else:
                admin_identity.suspend(db, target, payload.reason, now)
                admin_identity.record_admin_change(db, actor["account_id"], account_id, "account.suspend", now)
            return envelope(changed_account(db, account_id))

    @app.post("/api/internal/admin/users/{account_id}/unsuspend")
    def admin_unsuspend_user(account_id: AccountId, payload: AdminConfirmed, request: Request):
        administrator_identity(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            actor = registered_operator(db, payload.session_token, now, "users.unsuspend")
            target = editable_account(db, account_id)
            if target["suspended_at"] is not None:
                admin_identity.unsuspend(db, account_id)
                admin_identity.record_admin_change(db, actor["account_id"], account_id, "account.unsuspend", now)
            return envelope(changed_account(db, account_id))

    @app.post("/api/internal/admin/judge-actors")
    def admin_judge_actors(payload: JudgeActorLookup, request: Request):
        verify_client(request, settings.admin_client_secret, error_code="admin_client_unauthorized")
        ids = set(map(str, payload.account_ids))
        emails = set()
        for value in payload.emails:
            try:
                emails.add(email_address(value))
            except ValueError:
                continue
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, int(time.time()), "judge.queue.view")
            rows = db.execute(
                f"SELECT account_id, email, display_name, handle, is_service_master, suspended_at FROM accounts "
                f"WHERE account_id IN ({','.join('?' for _ in ids)}) "
                f"OR email IN ({','.join('?' for _ in emails)})",
                (*ids, *emails),
            )
            data = {"by_id": {}, "by_email": {}}
            for row in rows:
                value = {**{key: row[key] for key in ("account_id", "display_name", "handle")},
                         "can_access_admin": admin_identity.can_access_admin(db, row, master_email)}
                if row["account_id"] in ids:
                    data["by_id"][row["account_id"]] = value
                if row["email"] in emails:
                    data["by_email"][row["email"]] = value
            return envelope(data)

    @app.post("/api/internal/admin/platform-access")
    def admin_platform_access(payload: AccessDirectoryRequest, request: Request):
        administrator_identity(request)
        now = int(time.time())
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, now, "access_log.view")
            return envelope(access.directory(db, payload, now, master_email))

    @app.post("/api/internal/admin/mail/usage")
    def admin_mail_usage(payload: SessionToken, request: Request):
        verify_client(request, settings.admin_client_secret, error_code="admin_client_unauthorized")
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, int(time.time()), "mail.delivery.view")
            totals = mail.delivery_totals(db)
        return envelope(mail_usage(settings) | totals)

    @app.post("/api/internal/admin/mail/deliveries")
    def admin_mail_deliveries(payload: MailDirectoryRequest, request: Request):
        verify_client(request, settings.admin_client_secret, error_code="admin_client_unauthorized")
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, int(time.time()), "mail.delivery.view")
            return envelope(mail.list_deliveries(
                db, sender=payload.sender, status=payload.status, limit=payload.limit, offset=payload.offset,
            ))

    @app.post("/api/internal/admin/mail/logs")
    def admin_mail_logs(payload: MailLogRequest, request: Request):
        administrator_identity(request)
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, int(time.time()), "mail.logs.view")
            return envelope(mail.list_deliveries(
                db, sender=payload.sender, status=payload.status, limit=payload.limit, offset=payload.offset,
                terminal_only=True, platform=payload.platform, search=payload.search,
            ))

    @app.post("/api/internal/admin/mail/deliveries/lookup")
    def admin_mail_cancellation_lookup(payload: AdminLookup, request: Request):
        administrator_identity(request)
        now = int(time.time())
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, now, "mail.delivery.manage")
            return envelope(mail.lookup_queued(db, payload.search, payload.limit, now))

    @app.post("/api/internal/admin/mail/deliveries/{delivery_id}/cancel")
    def admin_cancel_mail(delivery_id: DeliveryId, payload: AdminMailCancellation, request: Request):
        administrator_identity(request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            actor = registered_operator(db, payload.session_token, now, "mail.delivery.manage")
            prior = mail.lookup(db, payload.sender, delivery_id)
            if prior is None:
                fail(404, "mail_not_found", "발송 내역을 찾을 수 없습니다.")
            if prior["status"] == "canceled":
                return envelope(prior)
            if prior["status"] != "queued":
                fail(409, "mail_not_queued", "대기 중인 메일만 취소할 수 있습니다.")
            receipt = mail.cancel(db, payload.sender, delivery_id)
            admin_identity.record_admin_change(db, actor["account_id"], delivery_id, "mail.delivery.cancel",
                                               now, sender=payload.sender)
            return envelope(receipt)

    @app.post("/api/internal/admin/identity-audit")
    def admin_identity_audit(payload: AdminAuditDirectory, request: Request):
        administrator_identity(request)
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, int(time.time()), "audit_log.view")
            total = db.execute("SELECT COUNT(*) FROM admin_identity_audit").fetchone()[0]
            rows = db.execute("""
                SELECT a.*, actor.email AS actor_email, actor.handle AS actor_handle,
                    actor.is_service_master AS actor_is_service_master, actor.suspended_at AS actor_suspended_at
                FROM admin_identity_audit AS a LEFT JOIN accounts AS actor ON actor.account_id = a.actor_account_id
                ORDER BY a.occurred_at DESC, a.audit_id DESC LIMIT ? OFFSET ?
            """, (payload.limit, payload.offset))
            items = []
            for row in rows:
                value = dict(row)
                actor = {"account_id": row["actor_account_id"], "email": row["actor_email"],
                         "handle": row["actor_handle"], "is_service_master": value.pop("actor_is_service_master"),
                         "suspended_at": value.pop("actor_suspended_at")}
                value.update(details=json.loads(row["details"]),
                             actor_can_access_admin=admin_identity.can_access_admin(db, actor, master_email))
                items.append(value)
            return envelope({"items": items, "total_count": total})

    @app.post("/api/internal/admin/inquiries")
    def admin_inquiries(payload: ContactInquiryDirectory, request: Request):
        verify_client(request, settings.admin_client_secret, error_code="admin_client_unauthorized")
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, int(time.time()), "inquiries.view")
            return envelope(contact.list_inquiries(
                db, service=payload.service, limit=payload.limit, offset=payload.offset,
            ))

    @app.post("/api/internal/admin/inquiries/lookup")
    def admin_inquiry_lookup(payload: AdminLookup, request: Request):
        administrator_identity(request)
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            registered_operator(db, payload.session_token, int(time.time()), "inquiries.update")
            return envelope(contact.lookup_pending(db, payload.search, payload.limit))

    @app.post("/api/internal/admin/inquiries/{inquiry_id}/answer")
    def admin_inquiry_answer(
        inquiry_id: Annotated[str, PathParameter(min_length=1, max_length=128)],
        payload: ContactInquiryAnswer, request: Request,
    ):
        verify_client(request, settings.admin_client_secret, error_code="admin_client_unauthorized")
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            administrator = registered_operator(db, payload.session_token, now, "inquiries.update")
            inquiry = contact.get_inquiry(db, inquiry_id)
            if inquiry is None:
                fail(404, "inquiry_not_found", "문의를 찾을 수 없습니다.")
            if inquiry["answer_body"] != payload.answer_body and not mail.configured(settings):
                fail(503, "mail_unavailable", "문의 답변 메일 전송이 아직 설정되지 않았습니다.")
            answered = contact.answer(db, inquiry, payload.answer_body, administrator["email"], now)
            if "inquiries.view" not in admin_identity.account_permissions(db, administrator, master_email):
                answered = {key: answered[key] for key in ("contact_inquiry_id", "title", "service", "status", "answered_at")}
            return envelope(answered)

    @app.post("/api/internal/admin/session")
    def admin_session(payload: SessionToken, request: Request):
        administrator_identity(request)
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            account = registered_operator(db, payload.session_token, int(time.time()))
            access.visit(db, request, account, "admin")
            return envelope(operator_session_data(db, account))

    @app.post("/api/internal/admin/judge-access")
    def judge_access(payload: SessionToken, request: Request):
        verify_client(request, settings.judge_admin_secret, error_code="admin_client_unauthorized")
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            account = registered_operator(db, payload.session_token, int(time.time()))
            return envelope({"permissions": [
                scope for scope in admin_identity.account_permissions(db, account, master_email) if scope.startswith("judge.")
            ]})

    @app.post("/api/internal/admin/logout")
    def admin_logout(payload: SessionToken, request: Request):
        verify_client(request, settings.admin_client_secret, error_code="admin_client_unauthorized")
        with connect(settings.database_path, write=True) as db:
            now = int(time.time())
            account = require_valid_session(db, payload.session_token, now)
            if not admin_identity.account_permissions(db, account, master_email):
                fail(403, "service_master_required", "서비스 운영 권한이 필요합니다.")
            revoke_session(db, payload.session_token, now, client="admin")
        return envelope({"revoked": True})

    def require_passkeys():
        if not settings.passkey_rp_id:
            fail(404, "passkeys_unavailable", "패스키 로그인이 설정되지 않았습니다.")

    def passkey_failed():
        fail(400, "invalid_passkey", "패스키 인증을 완료하지 못했습니다. 다시 시도해 주세요.")

    def require_recent_session(db: sqlite3.Connection, request: Request, now: int):
        account = current_session(db, request, now)
        if account["auth_at"] + 300 <= now:
            fail(403, "recent_login_required", "패스키를 변경하려면 로그아웃한 뒤 다시 로그인해 주세요.")
        return account

    @app.post("/api/auth/passkey/options")
    def login_passkey_options(payload: Identifier, request: Request):
        require_origin(request)
        require_passkeys()
        target = destination(settings, payload.client, payload.next)
        access.identify(request, client_for_destination(settings, target), identifier=payload.identifier)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            clean_expired(db, now)
            rate_limit(db, f"passkey-options:{digest(remote_address(request))}", settings.auth_requests_per_address, 600, now)
            email, account = identity_from_identifier(db, payload.identifier)
            identifier = email or payload.identifier.strip().lower()
            rate_limit(db, f"passkey-account:{digest(identifier)}", 20, 300, now)
            rows = passkeys.passkey_rows(db, account["account_id"]) if account else []
            # Keep a non-discoverable request shape even when no key matches.
            fallback_id = hmac.new(signing_key, f"passkey-credential:{identifier}".encode(), hashlib.sha256).digest()
            options = passkeys.authentication_options(settings.passkey_rp_id, rows, fallback_id=fallback_id)
            return envelope(passkeys.new_challenge(
                db, options, account["account_id"] if account else None, target, "login", None, now,
            ))

    @app.post("/api/auth/passkey/verify")
    def login_passkey_verify(payload: PasskeyProof, request: Request, response: Response):
        require_origin(request)
        require_passkeys()
        now = int(time.time())
        challenge = passkeys.take_challenge(settings.database_path, payload.challenge_id, "login", now)
        if challenge:
            access.identify(request, client_for_destination(settings, challenge["destination"]),
                            account_id=challenge["account_id"])
        if not challenge or not challenge["account_id"]:
            passkey_failed()
        with connect(settings.database_path, write=True) as db:
            candidate_id = payload.credential.get("id")
            if not isinstance(candidate_id, str) or len(candidate_id) > 1024:
                passkey_failed()
            credential = db.execute(
                "SELECT * FROM passkeys WHERE credential_id = ? AND account_id = ?",
                (candidate_id, challenge["account_id"]),
            ).fetchone()
            if not credential:
                passkey_failed()
            try:
                verified = passkeys.verify_assertion(
                    payload.credential, challenge, credential,
                    rp_id=settings.passkey_rp_id, origin=settings.public_origin,
                )
            except (WebAuthnException, ValueError, TypeError, KeyError):
                passkey_failed()
            db.execute(
                "UPDATE passkeys SET sign_count = ?, backed_up = ?, last_used_at = ? WHERE credential_id = ?",
                (verified.new_sign_count, int(verified.credential_backed_up), now, candidate_id),
            )
            account = db.execute(
                "SELECT * FROM accounts WHERE account_id = ?", (challenge["account_id"],),
            ).fetchone()
            return finish_login(
                db, request, response, account, challenge["destination"], "passkey_login", now,
            )

    @app.get("/api/account/passkeys")
    def browser_passkeys(request: Request):
        require_passkeys()
        with connect(settings.database_path) as db:
            account = current_session(db, request, int(time.time()))
            return envelope({"items": passkeys.list_credentials(db, account["account_id"])})

    @app.post("/api/account/passkeys/options")
    def register_passkey_options(request: Request):
        require_origin(request)
        require_passkeys()
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            clean_expired(db, now)
            account = require_recent_session(db, request, now)
            rate_limit(db, f"passkey-registration:{account['account_id']}", 10, 600, now)
            if len(passkeys.passkey_rows(db, account["account_id"])) >= 10:
                fail(409, "passkey_limit", "패스키는 최대 10개까지 등록할 수 있습니다.")
            options = passkeys.registration_options(db, settings.passkey_rp_id, account)
            return envelope(passkeys.new_challenge(
                db, options, account["account_id"], "/account", "register", account["session_id"], now,
            ))

    @app.post("/api/account/passkeys")
    def register_passkey(payload: PasskeyRegistration, request: Request):
        require_origin(request)
        require_passkeys()
        now = int(time.time())
        with connect(settings.database_path) as db:
            account = require_recent_session(db, request, now)
        challenge = passkeys.take_challenge(settings.database_path, payload.challenge_id, "register", now)
        if not challenge or challenge["session_id"] != account["session_id"]:
            passkey_failed()
        try:
            verified = passkeys.verify_attestation(
                payload.credential, challenge, rp_id=settings.passkey_rp_id, origin=settings.public_origin,
            )
        except (WebAuthnException, ValueError, TypeError, KeyError):
            passkey_failed()
        with connect(settings.database_path, write=True) as db:
            current = require_recent_session(db, request, int(time.time()))
            if current["session_id"] != challenge["session_id"]:
                passkey_failed()
            if len(passkeys.passkey_rows(db, account["account_id"])) >= 10:
                fail(409, "passkey_limit", "패스키는 최대 10개까지 등록할 수 있습니다.")
            try:
                passkeys.insert_credential(
                    db, payload.credential, verified, account["account_id"], payload.name.strip() or "내 패스키", now,
                )
            except sqlite3.IntegrityError:
                fail(409, "passkey_exists", "이미 등록한 패스키입니다.")
            record_account_activity(db, account["account_id"], "passkey_added", now)
            return envelope({"items": passkeys.list_credentials(db, account["account_id"])})

    @app.patch("/api/account/passkeys/{credential_id}")
    def rename_passkey(credential_id: str, payload: PasskeyName, request: Request):
        require_origin(request)
        require_passkeys()
        with connect(settings.database_path, write=True) as db:
            account = require_recent_session(db, request, int(time.time()))
            renamed = db.execute(
                "UPDATE passkeys SET name = ? WHERE account_id = ? AND credential_id = ?",
                (payload.name, account["account_id"], credential_id),
            )
            if not renamed.rowcount:
                fail(404, "passkey_not_found", "등록된 패스키를 찾을 수 없습니다.")
            return envelope({"items": passkeys.list_credentials(db, account["account_id"])})

    @app.delete("/api/account/passkeys/{credential_id}")
    def delete_passkey(credential_id: str, request: Request):
        require_origin(request)
        require_passkeys()
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            account = require_recent_session(db, request, now)
            deleted = db.execute(
                "DELETE FROM passkeys WHERE account_id = ? AND credential_id = ?",
                (account["account_id"], credential_id),
            )
            if deleted.rowcount:
                db.execute("DELETE FROM trusted_login_environments WHERE account_id = ?", (account["account_id"],))
                db.execute("DELETE FROM login_transfers WHERE account_id = ?", (account["account_id"],))
                record_account_activity(db, account["account_id"], "passkey_removed", now)
            return envelope({"items": passkeys.list_credentials(db, account["account_id"])})

    @app.post("/api/services/{client}/public-profiles/by-handle")
    def public_profile_by_handle(client: str, payload: HandleLookup, request: Request):
        require_client(client, request)
        try:
            handle = normalize_handle(payload.handle)
        except ValueError:
            account_missing()
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            row = db.execute("SELECT * FROM accounts WHERE handle = ? AND suspended_at IS NULL", (handle,)).fetchone()
            if not row:
                account_missing()
            return envelope({
                "account_id": row["account_id"],
                **avatars.public_profile(row, settings.public_origin),
                "service_admin": admin_identity.can_access_admin(db, row, master_email),
            })

    @app.post("/api/services/{client}/public-profiles")
    def public_profiles(client: str, payload: PublicProfiles, request: Request):
        require_client(client, request)
        # One post and a page of up to 100 comments. Return only public profile fields.
        ids = sorted(set(payload.account_ids))
        placeholders = ",".join("?" for _ in ids)
        with connect(settings.database_path) as db:
            rows = db.execute(f"""
                SELECT account_id, handle, avatar_emoji, avatar_version FROM accounts
                WHERE suspended_at IS NULL AND handle IS NOT NULL AND account_id IN ({placeholders})
            """, ids)
            return envelope({"profiles": {
                row["account_id"]: avatars.public_profile(row, settings.public_origin) for row in rows
            }})

    @app.post("/api/services/{client}/operator-badges")
    def operator_badges(client: str, request: Request):
        require_client(client, request)
        if client != "problems":
            fail(403, "service_access_denied", "문제집 표시 전용 경로입니다.")
        # Never use this display snapshot for authorization.
        with connect(settings.database_path) as db:
            db.execute("BEGIN")
            rows = db.execute("""
                SELECT a.account_id, a.handle, a.suspended_at, a.email, a.is_service_master
                FROM accounts AS a
                WHERE a.is_service_master = 1 OR a.account_id IN (
                    SELECT account_id FROM service_operator_grants
                )
            """)
            return {"data": {"badges": {
                row["account_id"]: row["handle"] for row in rows
                if admin_identity.can_access_admin(db, row, master_email)
            }}}

    @app.post("/api/services/{client}/admin-access")
    def service_admin_access(client: str, payload: SessionToken, request: Request):
        require_client(client, request)
        if client != "problems":
            fail(403, "service_access_denied", "문제집 운영 권한 확인 전용 경로입니다.")
        with connect(settings.database_path) as db:
            # Authorization must not link this service or issue user tokens.
            # A read transaction also keeps the account and live grants coherent.
            db.execute("PRAGMA query_only = ON")
            db.execute("BEGIN")
            actor = registered_operator(db, payload.session_token, int(time.time()))
            if actor["suspended_at"] is not None:
                raise SsoError(401, **suspension_error(actor["suspension_reason"]))
            scopes = admin_identity.account_permissions(db, actor, master_email)
            return envelope({
                "account_id": actor["account_id"],
                "is_service_master": is_canonical_master(actor, master_email),
                "can_access_admin": True,
                "permissions": [scope for scope in scopes if scope.startswith("problems.")],
            })

    @app.post("/api/services/{client}/author-access")
    def service_author_access(client: str, payload: AuthorAccess, request: Request):
        # This directory lookup is only for an already authenticated Problems
        # author or an Editor-signed author delegation. Administrator mutations
        # still require admin-access with the actual active SSO session.
        require_client(client, request)
        if client != "problems":
            fail(403, "service_access_denied", "문제집 작성자 권한 확인 전용 경로입니다.")
        with connect(settings.database_path) as db:
            db.execute("PRAGMA query_only = ON")
            db.execute("BEGIN")
            account = existing_account(db, payload.account_id)
            if account is None:
                account_missing()
            if account["suspended_at"] is not None:
                raise SsoError(401, **suspension_error(account["suspension_reason"]))
            scopes = admin_identity.account_permissions(db, account, master_email)
            return envelope({
                "account_id": account["account_id"],
                "is_service_master": is_canonical_master(account, master_email),
                "can_access_admin": admin_identity.can_access_admin(db, account, master_email),
                "permissions": [scope for scope in scopes if scope.startswith("problems.")],
            })

    @app.post("/api/services/{client}/session")
    def service_session(client: str, payload: ClientSession, request: Request):
        require_client(client, request)
        if not payload.issue_access_token:
            with connect(settings.database_path) as db:
                row = db.execute(
                    SESSION_SELECT + " JOIN client_sessions AS links ON links.session_id = sessions.session_id "
                    "WHERE sessions.token_hash = ? AND links.client = ? AND sessions.expires_at > ?",
                    (digest(payload.session_token), client, int(time.time())),
                ).fetchone()
                if row:
                    access.visit(db, request, row, client)
                    return envelope(operator_session_data(db, row, session=True))
        with connect(settings.database_path, write=True) as db:
            now = int(time.time())
            row = require_valid_session(db, payload.session_token, now)
            # Existing client links can finish their session. A new link requires an ID.
            if not row["handle"] and not db.execute(
                "SELECT 1 FROM client_sessions WHERE session_id = ? AND client = ?", (row["session_id"], client),
            ).fetchone():
                not_signed_in()
            linked = db.execute(
                "INSERT INTO client_sessions(session_id, client) VALUES (?, ?) ON CONFLICT DO NOTHING",
                (row["session_id"], client),
            )
            if linked.rowcount:
                record_account_activity(db, row["account_id"], "service_linked", now, client)
            access.visit(db, request, row, client)
            data = operator_session_data(db, row, session=True)
            if payload.issue_access_token:
                db.execute("DELETE FROM access_tokens WHERE expires_at <= ?", (now,))
                access_token = secrets.token_urlsafe(32)
                expires = min(row["expires_at"], now + settings.access_token_ttl_seconds)
                db.execute(
                    "INSERT INTO access_tokens(token_hash, session_id, client, expires_at) VALUES (?, ?, ?, ?)",
                    (digest(access_token), row["session_id"], client, expires),
                )
                data.update(access_token=access_token, access_expires_at=expires)
            return envelope(data)

    @app.post("/api/services/{client}/sessions/{session_id}/introspect")
    def service_introspection(client: str, session_id: str, request: Request):
        require_client(client, request)
        now = int(time.time())
        with connect(settings.database_path) as db:
            row = db.execute(
                SESSION_SELECT + " JOIN client_sessions AS links ON links.session_id = sessions.session_id "
                "WHERE sessions.session_id = ? AND links.client = ? AND sessions.expires_at > ?",
                (session_id, client, now),
            ).fetchone()
            if not row:
                if reason := admin_identity.suspended_reason(db, now, session_id=session_id, client=client):
                    raise SsoError(401, **suspension_error(reason))
                not_signed_in()
            access.visit(db, request, row, client)
            return envelope(operator_session_data(db, row, session=True))

    @app.post("/api/services/{client}/access-token/introspect")
    def service_access_introspection(client: str, payload: AccessToken, request: Request):
        require_client(client, request)
        now = int(time.time())
        with connect(settings.database_path) as db:
            row = db.execute(
                SESSION_SELECT + " JOIN access_tokens AS tokens ON tokens.session_id = sessions.session_id "
                "WHERE tokens.token_hash = ? AND tokens.client = ? AND tokens.expires_at > ? AND sessions.expires_at > ?",
                (digest(payload.access_token), client, now, now),
            ).fetchone()
            if not row:
                if reason := admin_identity.suspended_reason(db, now, access_hash=digest(payload.access_token), client=client):
                    raise SsoError(401, **suspension_error(reason))
                not_signed_in()
            access.visit(db, request, row, client)
            return envelope(operator_session_data(db, row, session=True))

    @app.post("/api/services/{client}/logout")
    def service_logout(client: str, payload: SessionToken, request: Request):
        require_client(client, request)
        with connect(settings.database_path, write=True) as db:
            return envelope({
                "revoked": revoke_session(db, payload.session_token, int(time.time()), client=client),
            })

    @app.post("/api/services/{client}/profile")
    def service_profile(client: str, payload: ClientProfile, request: Request):
        require_client(client, request)
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            row = require_valid_session(db, payload.session_token, now)
            update_account(db, row, payload)
            return envelope(operator_session_data(db, require_valid_session(db, payload.session_token, now), session=True))

    @app.post("/api/services/{client}/mail", status_code=202)
    def service_mail_submit(client: str, payload: MailSubmission, request: Request):
        require_client(client, request)
        if not mail.configured(settings):
            fail(503, "mail_unavailable", "서비스 메일 발송이 설정되지 않았습니다.")
        with connect(settings.database_path, write=True) as db:
            try:
                return envelope(mail.enqueue(db, sender=client, **payload.model_dump()))
            except mail.MailConflict:
                fail(409, "mail_delivery_conflict", "발송 ID에 저장된 메일과 내용이 다릅니다.")

    @app.post("/api/services/{client}/mail/{delivery_id}")
    def service_mail_receipt(client: str, delivery_id: DeliveryId, request: Request):
        require_client(client, request)
        with connect(settings.database_path) as db:
            receipt = mail.lookup(db, client, delivery_id)
        if receipt is None:
            fail(404, "mail_not_found", "발송 내역을 찾을 수 없습니다.")
        return envelope(receipt)

    @app.post("/api/services/{client}/mail/{delivery_id}/cancel")
    def service_mail_cancel(client: str, delivery_id: DeliveryId, request: Request):
        require_client(client, request)
        with connect(settings.database_path, write=True) as db:
            receipt = mail.cancel(db, client, delivery_id)
        if receipt is None:
            fail(404, "mail_not_found", "발송 내역을 찾을 수 없습니다.")
        return envelope(receipt)

    def find_account(column: str, value: str, *, client: str):
        with connect(settings.database_path) as db:
            # Keep the directory identity and live grants in one read snapshot.
            # The signed Editor bridge uses Contest's service credential; other
            # clients must not receive unrelated service-wide permissions.
            db.execute("BEGIN")
            row = db.execute(f"SELECT * FROM accounts WHERE {column} = ?", (value,)).fetchone()
            if not row and column == "email" and (account_id := admin_identity.alias_account_id(db, value)):
                row = existing_account(db, account_id)
            if not row:
                account_missing()
            result = {**account_data(row, master_email, avatar_origin=settings.public_origin), "can_access_admin": admin_identity.can_access_admin(db, row, master_email),
                      "membership_email": row["membership_email"] or row["email"],
                      "suspended": row["suspended_at"] is not None}
            if client == "contest":
                permissions = admin_identity.account_permissions(db, row, master_email) if row["handle"] and row["suspended_at"] is None else []
                result["permissions"] = [permission for permission in permissions if permission.startswith("contest.")]
            return envelope(result)

    @app.post("/api/services/{client}/accounts/by-email")
    def service_lookup_email(client: str, payload: EmailLookup, request: Request):
        require_client(client, request)
        try:
            value = email_address(payload.email)
        except ValueError:
            account_missing()
        return find_account("email", value, client=client)

    @app.post("/api/services/{client}/accounts/by-handle")
    def service_lookup_handle(client: str, payload: HandleLookup, request: Request):
        require_client(client, request)
        try:
            value = normalize_handle(payload.handle)
        except ValueError:
            account_missing()
        return find_account("handle", value, client=client)

    @app.post("/api/services/{client}/accounts/{account_id}")
    def service_lookup_account(client: str, account_id: str, request: Request):
        require_client(client, request)
        return find_account("account_id", account_id, client=client)

    return app


app = create_app()

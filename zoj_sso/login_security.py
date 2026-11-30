"""Account login proofs scoped to a browser cookie and trusted peer IP."""

import hashlib
import hmac
import ipaddress
import re
import secrets

from .store import digest

TRUST_SECONDS = 365 * 24 * 3600
TRANSFER_SECONDS = 300
DEVICE_PATTERN = re.compile(r"[A-Za-z0-9_-]{43}")


def device_cookie_name(settings):
    return "__Host-zoj_sso_device" if settings.env == "production" else "zoj_sso_device"


def read_device(request, settings):
    value = request.cookies.get(device_cookie_name(settings), "")
    return value if DEVICE_PATTERN.fullmatch(value) else None


def write_device(response, settings, device):
    response.set_cookie(
        device_cookie_name(settings), device, max_age=TRUST_SECONDS,
        httponly=True, secure=settings.env == "production", samesite="lax", path="/",
    )


def address_hash(signing_key, address):
    # The HTTP server resolves request.client from trusted ingress only.
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return None
    return hmac.new(signing_key, f"sso-login-ip:{ip}".encode(), hashlib.sha256).hexdigest()


def known_environment(db, account_id, device, network, now):
    if not device or not network:
        return False
    return db.execute(
        "SELECT 1 FROM trusted_login_environments "
        "WHERE account_id = ? AND device_hash = ? AND address_hash = ? AND expires_at > ?",
        (account_id, digest(device), network, now),
    ).fetchone() is not None


def remember_environment(db, account_id, device, network, now):
    if not network:
        return
    device_hash = digest(device)
    expires = now + TRUST_SECONDS
    db.execute(
        "UPDATE trusted_login_environments SET expires_at = ? "
        "WHERE account_id = ? AND device_hash = ? AND expires_at > ?",
        (expires, account_id, device_hash, now),
    )
    db.execute(
        "INSERT INTO trusted_login_environments(account_id, device_hash, address_hash, expires_at) VALUES (?, ?, ?, ?) "
        "ON CONFLICT(account_id, device_hash, address_hash) DO UPDATE SET expires_at = excluded.expires_at",
        (account_id, device_hash, network, expires),
    )


def active_sessions(db, account_id, now):
    return db.execute(
        "SELECT session_id, token_hash, environment, auth_at FROM sessions "
        "WHERE account_id = ? AND expires_at > ? ORDER BY session_id",
        (account_id, now),
    ).fetchall()


def session_snapshot(sessions):
    return digest("\n".join(row["session_id"] for row in sessions))


def prepare_transfer(db, account_id, device, network, target, action, sessions, now):
    transfer = secrets.token_urlsafe(32)
    db.execute(
        "INSERT INTO login_transfers(transfer_hash, account_id, device_hash, address_hash, destination, "
        "action, session_snapshot, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (digest(transfer), account_id, digest(device), network, target, action,
         session_snapshot(sessions), now + TRANSFER_SECONDS),
    )
    return transfer


def environment_label(user_agent):
    # Only fixed labels are returned; the User-Agent has no effect on trust.
    ua = user_agent[:2048].lower()
    browser = next((label for pattern, label in (
        (r"(?:edg|edga|edgios|edge)/", "Edge"),
        (r"samsungbrowser/", "Samsung Internet"),
        (r"(?:opr|opios)/", "Opera"),
        (r"(?:firefox|fxios)/", "Firefox"),
        (r"(?:chrome|crios)/", "Chrome"),
        (r"chromium/", "Chromium"),
        (r"version/[\d.]+.*safari/", "Safari"),
    ) if re.search(pattern, ua)), None)
    os = next((label for marker, label in (
        ("ipad", "iPadOS"), ("iphone", "iOS"), ("ipod", "iOS"),
        ("android", "Android"), ("windows", "Windows"), ("cros", "ChromeOS"),
        ("mac", "macOS"), ("linux", "Linux"),
    ) if marker in ua), None)
    return " · ".join(filter(None, (browser, os))) or "환경 정보 없음"

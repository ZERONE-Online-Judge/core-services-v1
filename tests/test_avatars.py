import hashlib
from io import BytesIO
import sqlite3
import struct
import time
import zlib

from fastapi.testclient import TestClient
from PIL import Image, PngImagePlugin
import pytest

from zoj_sso import avatars
from zoj_sso.main import COOKIE, create_app
from zoj_sso.settings import Settings
from zoj_sso.store import connect, digest, initialize

ORIGIN = "https://identity.test"
ACCOUNT = "legacy-user-123"
TOKEN = "test-avatar-session-" * 4
ADMIN_TOKEN = "test-avatar-master-" * 4
ADMIN_KEY = "test-avatar-admin-key-" * 3
CLIENT_KEY = "test-avatar-contest-key-" * 3
HEADERS = {"Origin": ORIGIN, "Content-Type": "image/png"}


@pytest.fixture
def photo_service(tmp_path):
    settings = Settings(_env_file=None, database_path=tmp_path / "photos.sqlite3", public_origin=ORIGIN,
                        client_origins={"contest": "https://contest.test", "admin": "https://admin.test"}, client_secrets={"contest": CLIENT_KEY},
                        admin_client_secret=ADMIN_KEY)
    with TestClient(create_app(settings), base_url=ORIGIN) as browser:
        now = int(time.time())
        with connect(settings.database_path, write=True) as db:
            for account_id, email, handle, token, master in (
                (ACCOUNT, "photo@example.org", "photo_user", TOKEN, 0),
                ("master-user", settings.service_master_email, "photo_master", ADMIN_TOKEN, 1),
            ):
                db.execute("INSERT INTO accounts(account_id,email,display_name,handle,created_at,is_service_master) "
                           "VALUES (?, ?, ?, ?, ?, ?)", (account_id, email, handle, handle, now, master))
                db.execute("INSERT INTO sessions(session_id,account_id,token_hash,created_at,expires_at,auth_at) "
                           "VALUES (?, ?, ?, ?, ?, ?)", (account_id + "-session", account_id, digest(token), now, now + 3600, now))
        browser.cookies.set(COOKIE, TOKEN)
        yield browser, settings


def picture(fmt="PNG", size=(900, 600), mode="RGB", **options):
    image = Image.new(mode, size, (30, 100, 200, 90) if mode == "RGBA" else (30, 100, 200))
    output = BytesIO()
    image.save(output, format=fmt, **options)
    return output.getvalue()


def upload(browser, content=None, mime="image/png", **options):
    return browser.put("/api/account/avatar", content=picture() if content is None else content,
                       headers={**HEADERS, "Content-Type": mime, **options})


def admin(browser, path, **data):
    return browser.post("/api/internal/admin/" + path, headers={"Authorization": "Bearer " + ADMIN_KEY},
                        json={"session_token": ADMIN_TOKEN, **data})


@pytest.mark.parametrize("fmt,mime,mode", [("JPEG", "image/jpeg", "RGB"), ("PNG", "image/png", "RGBA"), ("WEBP", "image/webp", "RGB")])
def test_photo_is_resized_reencoded_and_persisted(photo_service, fmt, mime, mode):
    browser, settings = photo_service
    source = picture(fmt, mode=mode)
    response = upload(browser, source, mime)
    assert response.status_code == 200, response.text
    profile = response.json()["data"]
    url = profile["avatar_url"]
    assert url.startswith(ORIGIN + f"/api/public/avatars/{ACCOUNT}/") and url.endswith(".webp")
    assert profile["avatar_emoji"] is None
    browser.cookies.clear()
    result = browser.get(url)
    assert result.status_code == 200
    assert result.headers["content-type"] == "image/webp"
    assert result.headers["x-content-type-options"] == "nosniff"
    assert result.headers["cross-origin-resource-policy"] == "cross-origin"
    assert result.headers["cache-control"] == "public, max-age=31536000, immutable"
    assert len(result.content) <= 102400
    version = hashlib.sha256(result.content).hexdigest()
    assert url.endswith(version + ".webp")
    assert result.headers["etag"] == f'"{version}"'
    with Image.open(BytesIO(result.content)) as saved:
        assert saved.format == "WEBP" and saved.size == (256, 256)
        assert saved.n_frames == 1
        if mode == "RGBA":
            assert saved.mode == "RGBA" and saved.getpixel((128, 128))[3] == 90
    cached = browser.get(url, headers={"If-None-Match": result.headers["etag"]})
    assert cached.status_code == 304 and cached.content == b""
    assert cached.headers["cache-control"] == result.headers["cache-control"]
    head = browser.head(url)
    assert head.status_code == 200 and head.content == b""
    assert int(head.headers["content-length"]) == len(result.content)
    initialize(settings.database_path)
    with connect(settings.database_path) as db:
        row = db.execute("SELECT version,image FROM account_avatars WHERE account_id = ?", (ACCOUNT,)).fetchone()
        assert row["version"] == version and row["image"] == result.content
        assert db.execute("SELECT avatar_version FROM accounts WHERE account_id = ?", (ACCOUNT,)).fetchone()[0] == version


def test_photo_has_correct_exif_orientation_and_no_private_metadata():
    image = Image.new("RGB", (120, 80), "red")
    image.paste("blue", (60, 0, 120, 80))
    exif = Image.Exif()
    exif[274] = 6
    exif[315] = "PRIVATE-PHOTO-OWNER"
    source = BytesIO()
    image.save(source, format="JPEG", quality=100, subsampling=0, exif=exif, icc_profile=b"PRIVATE-ICC")
    saved = avatars.prepare_photo(source.getvalue(), "image/jpeg")
    with Image.open(BytesIO(saved)) as output:
        top, bottom = output.getpixel((128, 40)), output.getpixel((128, 215))
        assert top[0] > 200 and top[2] < 50
        assert bottom[2] > 200 and bottom[0] < 50
        assert not output.getexif()
        assert not ({"exif", "xmp", "icc_profile"} & output.info.keys())
    assert b"PRIVATE" not in saved
    metadata = PngImagePlugin.PngInfo()
    metadata.add_text("XML:com.adobe.xmp", "PRIVATE-PNG-METADATA")
    assert b"PRIVATE" not in avatars.prepare_photo(picture(pnginfo=metadata), "image/png")


def test_photo_is_projected_in_all_identity_surfaces(photo_service):
    browser, _ = photo_service
    url = upload(browser).json()["data"]["avatar_url"]
    assert browser.get("/api/account").json()["data"]["avatar_url"] == url
    header = browser.get("/api/header-session").json()["data"]["account"]
    assert header["avatar_url"] == url and "avatar_version" not in header
    values = admin(browser, "users").json()["data"]["items"]
    assert next(item for item in values if item["account_id"] == ACCOUNT)["avatar_url"] == url
    assert admin(browser, f"users/{ACCOUNT}").json()["data"]["avatar_url"] == url
    assert admin(browser, "users/lookup", search="photo_user").json()["data"]["items"][0]["avatar_url"] == url
    service = {"Authorization": "Bearer " + CLIENT_KEY}
    session = browser.post("/api/services/contest/session", headers=service, json={"session_token": TOKEN}).json()["data"]
    assert session["avatar_url"] == url
    assert browser.post("/api/services/contest/accounts/by-handle", headers=service,
                        json={"handle": "photo_user"}).json()["data"]["avatar_url"] == url
    assert browser.post(f"/api/services/contest/sessions/{session['session_id']}/introspect", headers=service).json()["data"]["avatar_url"] == url
    assert browser.get("/account").headers["content-security-policy"].endswith("img-src 'self' blob:")


@pytest.mark.parametrize("emoji", [None, "🦦"])
def test_emoji_and_default_remove_photo_without_touching_unrelated_updates(photo_service, emoji):
    browser, settings = photo_service
    url = upload(browser).json()["data"]["avatar_url"]
    renamed = browser.put("/api/account/profile", headers={"Origin": ORIGIN}, json={"display_name": "보존"}).json()["data"]
    assert renamed["avatar_url"] == url
    changed = browser.put("/api/account/profile", headers={"Origin": ORIGIN}, json={"avatar_emoji": emoji})
    assert changed.status_code == 200, changed.text
    assert changed.json()["data"]["avatar_url"] is None
    assert changed.json()["data"]["avatar_emoji"] == emoji
    assert browser.get(url).status_code == 404
    assert browser.get(url).headers["cache-control"] == "no-store"
    with connect(settings.database_path) as db:
        assert db.execute("SELECT COUNT(*) FROM account_avatars").fetchone()[0] == 0
    uploaded = upload(browser).json()["data"]
    assert uploaded["avatar_url"] and uploaded["avatar_emoji"] is None


def test_admin_explicit_default_resets_photo_even_when_emoji_already_null(photo_service):
    browser, _ = photo_service
    url = upload(browser).json()["data"]["avatar_url"]
    result = admin(browser, f"users/{ACCOUNT}/update", avatar_emoji=None, confirm=True)
    assert result.status_code == 200, result.text
    assert result.json()["data"]["avatar_url"] is None
    assert browser.get(url).status_code == 404


@pytest.mark.parametrize("content,mime,code,status", [
    (b"", "image/png", "avatar_file_size", 413),
    (b"not-an-image", "image/png", "invalid_avatar_image", 422),
    (b"<svg xmlns='http://www.w3.org/2000/svg'/>", "image/svg+xml", "unsupported_avatar_type", 415),
    (b"GIF89a", "image/png", "invalid_avatar_image", 422),
    (b"anything", "application/octet-stream", "unsupported_avatar_type", 415),
])
def test_invalid_images_do_not_overwrite_photo(photo_service, content, mime, code, status):
    browser, _ = photo_service
    url = upload(browser).json()["data"]["avatar_url"]
    failed = upload(browser, content, mime)
    assert failed.status_code == status, failed.text
    assert failed.json()["error"]["code"] == code
    assert browser.get("/api/account").json()["data"]["avatar_url"] == url


def test_image_mime_must_match_real_format(photo_service):
    browser, _ = photo_service
    failed = upload(browser, picture("JPEG"), "image/png")
    assert failed.status_code == 415
    assert failed.json()["error"]["code"] == "unsupported_avatar_type"


def test_oversize_is_rejected_with_and_without_content_length(photo_service):
    browser, _ = photo_service
    too_large = b"x" * (avatars.MAX_UPLOAD_BYTES + 1)
    assert upload(browser, too_large).status_code == 413
    streamed = browser.put("/api/account/avatar", headers=HEADERS,
                           content=iter((too_large[:5_000_000], too_large[5_000_000:])))
    assert streamed.status_code == 413


@pytest.mark.parametrize("fmt,mime", [("PNG", "image/png"), ("WEBP", "image/webp")])
def test_animation_is_rejected(photo_service, fmt, mime):
    browser, _ = photo_service
    source = BytesIO()
    Image.new("RGB", (50, 50), "red").save(source, format=fmt, save_all=True,
                                           append_images=[Image.new("RGB", (50, 50), "blue")], duration=100)
    failed = upload(browser, source.getvalue(), mime)
    assert failed.status_code == 422, failed.text
    assert failed.json()["error"]["code"] == "animated_avatar"


def test_decompression_bomb_and_extreme_dimension_are_rejected(photo_service):
    browser, _ = photo_service
    encoded = bytearray(picture(size=(20, 20)))
    encoded[16:24] = struct.pack(">II", 100_000, 100_000)
    encoded[29:33] = struct.pack(">I", zlib.crc32(encoded[12:29]))
    for content in (bytes(encoded), picture(size=(20_000, 1))):
        response = upload(browser, content)
        assert response.status_code == 422, response.text
        assert response.json()["error"]["code"] == "avatar_dimensions"


def test_truncated_image_is_rejected(photo_service):
    browser, _ = photo_service
    content = picture("JPEG")
    failed = upload(browser, content[:len(content) // 2], "image/jpeg")
    assert failed.status_code == 422
    assert failed.json()["error"]["code"] == "invalid_avatar_image"


def test_upload_requires_live_session_and_same_origin(photo_service):
    browser, settings = photo_service
    assert upload(browser, Origin="https://other.test").status_code == 403
    browser.cookies.clear()
    assert upload(browser).status_code == 401
    browser.cookies.set(COOKIE, TOKEN)
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE sessions SET expires_at = ? WHERE account_id = ?", (int(time.time()) - 1, ACCOUNT))
    assert upload(browser).status_code == 401


def test_session_is_rechecked_after_image_processing(photo_service, monkeypatch):
    browser, settings = photo_service
    prepare = avatars.prepare_photo

    def expire_then_prepare(*args):
        with connect(settings.database_path, write=True) as db:
            db.execute("DELETE FROM sessions WHERE account_id = ?", (ACCOUNT,))
        return prepare(*args)

    monkeypatch.setattr(avatars, "prepare_photo", expire_then_prepare)
    response = upload(browser)
    assert response.status_code == 401
    with connect(settings.database_path) as db:
        assert db.execute("SELECT COUNT(*) FROM account_avatars").fetchone()[0] == 0


def test_upload_rate_and_processing_concurrency_are_bounded(photo_service):
    browser, _ = photo_service
    assert avatars._processing.acquire(blocking=False)
    try:
        busy = upload(browser)
    finally:
        avatars._processing.release()
    assert busy.status_code == 429 and busy.json()["error"]["code"] == "avatar_processing_busy"
    for _ in range(5):
        assert upload(browser, b"bad").status_code == 422
    limited = upload(browser)
    assert limited.status_code == 429 and limited.json()["error"]["code"] == "rate_limited"


def test_previous_hash_cannot_read_replacement_or_other_account(photo_service):
    browser, _ = photo_service
    original = upload(browser).json()["data"]["avatar_url"]
    replacement = upload(browser, picture(size=(300, 300), mode="RGBA")).json()["data"]["avatar_url"]
    assert original != replacement
    assert browser.get(original).status_code == 404
    assert browser.get(replacement.replace(ACCOUNT, "master-user")).status_code == 404
    assert browser.get(replacement.replace(replacement.rsplit("/", 1)[1], "bad.webp")).status_code == 422


def test_legacy_schema_migration_preserves_accounts_and_existing_emoji(tmp_path):
    path = tmp_path / "legacy.sqlite3"
    with sqlite3.connect(path) as db:
        db.execute("CREATE TABLE accounts(account_id TEXT PRIMARY KEY, email TEXT UNIQUE, display_name TEXT, "
                   "handle TEXT UNIQUE, password_hash TEXT, is_service_master INTEGER, created_at INTEGER, avatar_emoji TEXT)")
        db.execute("INSERT INTO accounts VALUES ('legacy', 'legacy@example.org', 'Legacy', 'legacy', NULL, 0, 1, '🦦')")
    initialize(path)
    initialize(path)
    with connect(path) as db:
        row = db.execute("SELECT * FROM accounts").fetchone()
        assert row["avatar_emoji"] == "🦦" and row["avatar_version"] is None
        assert row["email"] == "legacy@example.org"
        assert avatars.avatar_url(row, ORIGIN) is None
        assert db.execute("SELECT COUNT(*) FROM account_avatars").fetchone()[0] == 0

"""Decode untrusted profile photos and persist only a small, metadata-free image."""

import hashlib
from io import BytesIO
import sqlite3
import threading
from urllib.parse import quote
import warnings

from PIL import Image, ImageOps, UnidentifiedImageError

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 50_000_000
MAX_IMAGE_DIMENSION = 16_384
AVATAR_SIZE = 256
MAX_STORED_BYTES = 100 * 1024
FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}
DEFAULT_ORIGIN = "https://sso.zoj.kr"

# Bound both decoder allocations and concurrent CPU/memory use within each worker.
Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS
_processing = threading.BoundedSemaphore(1)


class AvatarError(ValueError):
    def __init__(self, code: str, message: str, status: int = 422):
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


def avatar_url(account: sqlite3.Row, origin: str = DEFAULT_ORIGIN) -> str | None:
    version = account["avatar_version"]
    if not version:
        return None
    return f"{origin.rstrip('/')}/api/public/avatars/{quote(account['account_id'], safe='')}/{version}.webp"


def public_profile(account: sqlite3.Row, origin: str) -> dict:
    """Single display contract for the signed-in user and other users."""
    return {
        "handle": account["handle"],
        "avatar_emoji": account["avatar_emoji"],
        "avatar_url": avatar_url(account, origin),
    }


def clear_photo(db: sqlite3.Connection, account_id: str) -> None:
    db.execute("UPDATE accounts SET avatar_version = NULL WHERE account_id = ?", (account_id,))
    db.execute("DELETE FROM account_avatars WHERE account_id = ?", (account_id,))


def save_photo(db: sqlite3.Connection, account_id: str, image: bytes, now: int) -> None:
    version = hashlib.sha256(image).hexdigest()
    db.execute(
        "INSERT INTO account_avatars(account_id, version, image, updated_at) VALUES (?, ?, ?, ?) "
        "ON CONFLICT(account_id) DO UPDATE SET version = excluded.version, image = excluded.image, "
        "updated_at = excluded.updated_at",
        (account_id, version, image, now),
    )
    db.execute("UPDATE accounts SET avatar_version = ?, avatar_emoji = NULL WHERE account_id = ?", (version, account_id))


def prepare_photo(content: bytes, content_type: str) -> bytes:
    if content_type not in FORMATS:
        raise AvatarError("unsupported_avatar_type", "JPG, PNG, WebP 사진을 선택해 주세요.", 415)
    if not content or len(content) > MAX_UPLOAD_BYTES:
        raise AvatarError("avatar_file_size", "10MB 이하의 사진을 선택해 주세요.", 413)
    if not _processing.acquire(blocking=False):
        raise AvatarError("avatar_processing_busy", "다른 사진을 처리 중입니다. 잠시 후 다시 시도해 주세요.", 429)
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            try:
                with Image.open(BytesIO(content), formats=list(FORMATS.values())) as source:
                    if source.format != FORMATS[content_type]:
                        raise AvatarError("unsupported_avatar_type", "사진의 파일 형식이 올바르지 않습니다.", 415)
                    if (source.width > MAX_IMAGE_DIMENSION or source.height > MAX_IMAGE_DIMENSION
                            or source.width * source.height > MAX_IMAGE_PIXELS):
                        raise AvatarError("avatar_dimensions", "사진의 해상도가 너무 큽니다. 작은 사진으로 다시 선택해 주세요.")
                    if getattr(source, "n_frames", 1) != 1:
                        raise AvatarError("animated_avatar", "움직이는 사진은 사용할 수 없습니다. 일반 사진을 선택해 주세요.")
                    source.verify()
                with Image.open(BytesIO(content), formats=list(FORMATS.values())) as source:
                    # JPEG draft decoding avoids allocating the full camera sensor image.
                    source.draft("RGB", (1024, 1024))
                    source.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
                    oriented = ImageOps.exif_transpose(source)
                    mode = "RGBA" if "A" in oriented.getbands() or "transparency" in oriented.info else "RGB"
                    fitted = ImageOps.fit(oriented.convert(mode), (AVATAR_SIZE, AVATAR_SIZE), Image.Resampling.LANCZOS)
                    # A fresh pixel-only image deliberately drops EXIF, GPS, XMP and ICC data.
                    clean = Image.new(mode, fitted.size)
                    clean.paste(fitted)
                    output = BytesIO()
                    clean.save(output, format="WEBP", quality=85, method=4, exif=b"", icc_profile=None)
                    result = output.getvalue()
            except (Image.DecompressionBombWarning, Image.DecompressionBombError) as error:
                raise AvatarError("avatar_dimensions", "사진의 해상도가 너무 큽니다. 작은 사진으로 다시 선택해 주세요.") from error
            except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as error:
                if isinstance(error, AvatarError):
                    raise
                raise AvatarError("invalid_avatar_image", "사진을 읽을 수 없습니다. 다른 사진을 선택해 주세요.") from error
        if len(result) > MAX_STORED_BYTES:
            raise AvatarError("avatar_output_size", "사진을 저장할 수 없습니다. 다른 사진을 선택해 주세요.")
        return result
    finally:
        _processing.release()

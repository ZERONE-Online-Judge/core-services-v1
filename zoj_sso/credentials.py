"""Password hashes use the original ZOJ versioned PBKDF2 format."""

import hashlib
import hmac
import re
import secrets
import string

from pydantic import EmailStr, TypeAdapter, ValidationError

ROUNDS = 600_000
EMAIL = TypeAdapter(EmailStr)
LEGACY_HANDLE = re.compile(r"[a-z0-9][a-z0-9_]{2,23}")
NEW_HANDLE = re.compile(r"[a-z0-9_.]{4,16}")


def email_address(value: str) -> str:
    return str(EMAIL.validate_python(value.strip())).lower()


def normalize_identifier(value: str) -> tuple[str, str]:
    if "@" in value:
        try:
            return "email", email_address(value)
        except ValidationError as error:
            raise ValueError("올바른 이메일 주소를 입력해 주세요.") from error
    return "handle", normalize_handle(value)


def normalize_handle(value: str) -> str:
    value = value.strip().lower()
    if not (NEW_HANDLE.fullmatch(value) or LEGACY_HANDLE.fullmatch(value)):
        raise ValueError("등록한 아이디를 올바르게 입력해 주세요.")
    return value


def validate_new_handle(value: str) -> str:
    if not NEW_HANDLE.fullmatch(value):
        raise ValueError("영문 소문자, 숫자, 밑줄(_), 마침표(.)로 4~16자를 입력해 주세요.")
    return value


def validate_password(password: str) -> str:
    classes = (string.ascii_letters, string.digits, string.punctuation)
    if (
        not 8 <= len(password) <= 128
        or any(char not in "".join(classes) for char in password)
        or not all(any(char in group for char in password) for group in classes)
    ):
        raise ValueError("영문자, 숫자, 특수문자를 포함한 비밀번호를 8~128자로 입력해 주세요.")
    return password


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", validate_password(password).encode(), bytes.fromhex(salt), ROUNDS)
    return f"pbkdf2-sha256-v1${ROUNDS}${salt}${digest.hex()}"


DUMMY_HASH = hash_password("Unknown1!DummyPassword")


def verify_password(password: str, encoded: str | None) -> bool:
    try:
        algorithm, rounds, salt, expected = (encoded or DUMMY_HASH).split("$")
        if algorithm != "pbkdf2-sha256-v1" or rounds != str(ROUNDS) or len(salt) != 32 or len(expected) != 64:
            return False
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), ROUNDS).hex()
        return bool(encoded) and hmac.compare_digest(actual, expected)
    except (ValueError, UnicodeError):
        return False

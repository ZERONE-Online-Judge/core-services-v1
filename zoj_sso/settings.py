from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import EmailStr, Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

CLIENTS = {"contest", "editor", "problems"}
BROWSER_CLIENTS = CLIENTS | {"admin"}


def normalized_origin(value: str) -> str:
    url = urlsplit(value)
    if (
        url.scheme not in {"http", "https"}
        or not url.hostname
        or url.username
        or url.password
        or url.path not in {"", "/"}
        or url.query
        or url.fragment
        or any(character.isspace() or character == "\\" for character in value)
    ):
        raise ValueError("Use an HTTP or HTTPS origin without a path")
    if url.port is not None and url.port <= 0:
        raise ValueError("Use a valid origin port")
    return value.rstrip("/")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="SSO_", env_file=".env", extra="ignore", hide_input_in_errors=True,
                                      populate_by_name=True)

    env: str = "development"
    database_path: Path = Path("data/identity.sqlite3")
    public_origin: str = "http://localhost:8180"
    home_origin: str = "https://zoj.kr"
    client_origins: dict[str, str] = Field(default_factory=dict)
    client_secrets: dict[str, SecretStr] = Field(default_factory=dict)
    admin_client_secret: SecretStr | None = None
    service_master_email: EmailStr = "zoj.service@gmail.com"
    judge_admin_secret: SecretStr | None = Field(default=None, validation_alias="JUDGE_ADMIN_SECRET")
    cookie_domain: str | None = None
    signing_key: SecretStr | None = None
    session_ttl_seconds: int = Field(default=14 * 24 * 3600, ge=300, le=30 * 24 * 3600)
    access_token_ttl_seconds: int = Field(default=900, ge=30, le=3600)
    otp_ttl_seconds: int = Field(default=300, ge=30, le=900)
    auth_requests_per_address: int = Field(default=120, ge=1, le=1500)
    allow_demo_otp: bool = False
    passkey_rp_id: str | None = None
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_username: str | None = None
    smtp_password: SecretStr | None = None
    smtp_from_email: str | None = None
    smtp_use_tls: bool = True
    smtp_timeout_seconds: int = Field(default=15, ge=1, le=60)
    mail_provider: Literal["smtp", "resend"] = "smtp"
    resend_api_key: SecretStr | None = None
    resend_from_email: str | None = None
    resend_api_url: str = "https://api.resend.com"
    resend_rate_per_second: float = Field(default=10, ge=0, le=1000)
    mail_poll_seconds: float = Field(default=0.5, ge=0.1, le=30)
    mail_max_attempts: int = Field(default=5, ge=1, le=20)
    mail_receipt_ttl_seconds: int = Field(default=30 * 24 * 3600, ge=86400, le=90 * 86400)
    mail_concurrency: int = Field(default=4, ge=1, le=16)

    @model_validator(mode="after")
    def validate_configuration(self):
        self.service_master_email = self.service_master_email.lower()
        self.public_origin = normalized_origin(self.public_origin)
        self.home_origin = normalized_origin(self.home_origin)
        if self.env not in {"development", "production"}:
            raise ValueError("SSO_ENV must be development or production")
        if set(self.client_secrets) - CLIENTS or set(self.client_origins) - BROWSER_CLIENTS:
            raise ValueError("Unknown SSO client")
        self.client_origins = {
            client: normalized_origin(origin) for client, origin in self.client_origins.items()
        }
        secrets = [value.get_secret_value() for value in self.client_secrets.values()]
        if any(len(secret) < 32 for secret in secrets) or len(secrets) != len(set(secrets)):
            raise ValueError("Each SSO client needs its own secret of at least 32 characters")
        if self.signing_key and (
            len(self.signing_key.get_secret_value()) < 32 or self.signing_key.get_secret_value() in secrets
        ):
            raise ValueError("Use an independent signing key of at least 32 characters")
        if self.admin_client_secret is not None:
            admin_secret = self.admin_client_secret.get_secret_value()
            if (
                "admin" not in self.client_origins or len(admin_secret) < 32 or admin_secret in secrets
                or (self.signing_key and self.signing_key.get_secret_value() == admin_secret)
            ):
                raise ValueError("Register the Admin origin and a dedicated Admin SSO secret of at least 32 characters")
        if self.judge_admin_secret is not None:
            judge_secret = self.judge_admin_secret.get_secret_value()
            if len(judge_secret) < 32 or judge_secret in secrets or any(
                key and judge_secret == key.get_secret_value() for key in (self.admin_client_secret, self.signing_key)
            ):
                raise ValueError("Use a separate Judge administrator secret of at least 32 characters")
        domain = self.cookie_domain.lstrip(".").lower() if self.cookie_domain else None
        if domain:
            for origin in [self.public_origin, *self.client_origins.values()]:
                host = urlsplit(origin).hostname or ""
                if host != domain and not host.endswith("." + domain):
                    raise ValueError("SSO cookie domain must cover the SSO host and all configured client origins")
        if self.passkey_rp_id and (
            not self.passkey_rp_id.strip()
            or any(character in self.passkey_rp_id for character in "/:@")
            or (
                urlsplit(self.public_origin).hostname != self.passkey_rp_id
                and not (urlsplit(self.public_origin).hostname or "").endswith("." + self.passkey_rp_id)
            )
        ):
            raise ValueError("SSO passkey RP ID must cover the public SSO host")
        resend = urlsplit(self.resend_api_url)
        if (
            resend.scheme not in {"http", "https"} or not resend.hostname
            or resend.username or resend.password or resend.query or resend.fragment
            or (self.env == "production" and self.mail_provider == "resend" and resend.scheme != "https")
        ):
            raise ValueError("Use a fixed Resend API URL and HTTPS in production")
        if 0 < self.resend_rate_per_second < 1:
            raise ValueError("Use 0 to disable pacing or at least 1 Resend request per second")
        if self.env == "production":
            if self.allow_demo_otp:
                raise ValueError("Demo OTP cannot be enabled in production")
            if not self.signing_key:
                raise ValueError("SSO_SIGNING_KEY is required in production")
            if not all(origin.startswith("https://") for origin in [self.public_origin, self.home_origin, *self.client_origins.values()]):
                raise ValueError("Production SSO origins must use HTTPS")
            if set(self.client_origins) & CLIENTS != set(self.client_secrets):
                raise ValueError("Every configured client origin must have a matching secret")
            if not domain and any(
                urlsplit(origin).hostname != urlsplit(self.public_origin).hostname
                for origin in self.client_origins.values()
            ):
                raise ValueError("SSO_COOKIE_DOMAIN is required when clients use different hosts")
        return self

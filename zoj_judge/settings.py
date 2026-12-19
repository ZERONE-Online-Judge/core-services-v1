from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


Service = Literal["contest", "editor", "problems"]
SERVICES = ("contest", "editor", "problems")


def origin(value: str, *, allow_path: bool = False) -> str:
    parsed = urlsplit(value)
    if (
        parsed.scheme not in {"http", "https"} or not parsed.hostname
        or parsed.username is not None or parsed.password is not None or parsed.fragment
        or (not allow_path and (parsed.path not in {"", "/"} or parsed.query))
        or any(character.isspace() or character == "\\" for character in value)
    ):
        raise ValueError("Use a fixed HTTP(S) origin")
    port = parsed.port or (443 if parsed.scheme == "https" else 80)
    return f"{parsed.scheme}://{parsed.hostname}:{port}"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="JUDGE_", env_file=".env", extra="ignore")

    database_path: Path = Path("data/judge.sqlite3")
    prepared_artifacts_enabled: bool = False
    prepared_cache_bytes: int = Field(default=4 * 1024**3, ge=1024, le=64 * 1024**3)
    artifact_dir: Path = Path("data/judge-artifacts")
    public_origin: str = "http://127.0.0.1:8181"
    client_secrets: dict[Service, SecretStr] = Field(default_factory=dict)
    node_secrets: dict[str, SecretStr] = Field(default_factory=dict)
    node_pools: dict[str, list[Service]] = Field(default_factory=dict)
    admin_secret: SecretStr | None = None
    admin_identity_origin: str = "http://sso:8180"
    artifact_origins: list[str] = Field(default_factory=list)
    concurrent_limits: dict[Service, int] = Field(default_factory=lambda: {"contest": 1024, "editor": 16, "problems": 16})
    editor_pending_limit: int | None = Field(default=None, ge=1, le=100_000)
    problems_artifact_quota_bytes: int | None = Field(default=None, ge=1024, le=1024**4)
    editor_artifact_quota_bytes: int | None = Field(default=None, ge=1024, le=1024**4)
    pending_limit: int = Field(default=1500, ge=1, le=100_000)
    contest_reserved_slots: int = Field(default=1, ge=0, le=1024)
    lease_seconds: int = Field(default=180, ge=1, le=3600)
    max_attempts: int = Field(default=3, ge=1, le=20)
    node_online_seconds: int = Field(default=120, ge=10, le=3600)
    claim_batch_limit: int = Field(default=8, ge=1, le=100)
    long_poll_limit_seconds: int = Field(default=20, ge=0, le=60)
    max_assignment_bytes: int = Field(default=16 * 1024**2, ge=1024, le=64 * 1024**2)
    max_artifact_bytes: int = Field(default=768 * 1024**2, ge=1024, le=1024**3)
    artifact_quota_bytes: int = Field(default=16 * 1024**3, ge=1024, le=1024**4)
    max_result_bytes: int = Field(default=768 * 1024**2, ge=1024, le=1024**3)
    inline_result_bytes: int = Field(default=1024**2, ge=1024, le=16 * 1024**2)
    terminal_retention_seconds: int = Field(default=7 * 86400, ge=3600, le=90 * 86400)
    artifact_retention_seconds: int = Field(default=24 * 3600, ge=3600, le=90 * 86400)

    def pending_capacity(self, service: Service) -> int:
        return (self.editor_pending_limit or self.pending_limit) if service == "editor" else self.pending_limit

    def artifact_capacity(self, service: Service) -> int:
        if service == "problems":
            return self.problems_artifact_quota_bytes or self.artifact_quota_bytes
        return (self.editor_artifact_quota_bytes or self.artifact_quota_bytes) if service == "editor" else self.artifact_quota_bytes

    @model_validator(mode="after")
    def configuration(self):
        origin(self.public_origin)
        self.public_origin = self.public_origin.rstrip("/")
        origin(self.admin_identity_origin)
        self.admin_identity_origin = self.admin_identity_origin.rstrip("/")
        self.artifact_origins = [origin(value) for value in self.artifact_origins]
        if any(not 1 <= value <= 10000 for value in self.concurrent_limits.values()):
            raise ValueError("Concurrent limits must be between 1 and 10000")
        secrets = [*self.client_secrets.values(), *self.node_secrets.values()]
        if self.admin_secret is not None:
            secrets.append(self.admin_secret)
        values = [secret.get_secret_value() for secret in secrets]
        if any(len(value) < 32 for value in values) or len(set(values)) != len(values):
            raise ValueError("Use different Judge secrets of at least 32 characters")
        if set(self.node_pools) - set(self.node_secrets) or any(not services for services in self.node_pools.values()):
            raise ValueError("A Judge node pool needs a provisioned node and at least one service")
        return self

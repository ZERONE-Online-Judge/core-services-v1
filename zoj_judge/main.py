"""Core scheduler using the existing judge agent's lease wire protocol."""

import asyncio
import base64
import hashlib
import json
import logging
import re
import sqlite3
import tempfile
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from typing import Annotated, Literal
from zipfile import BadZipFile

import httpx
from fastapi import FastAPI, HTTPException, Path as RoutePath, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator, model_validator

from . import archive, cache_inventory, cold_cache, packed, progress_history
from .diagnostics import record_upload
from .history import history
from .inspection import failures, inspect_job
from .actor_references import reference_from_headers
from .settings import SERVICES, Service, Settings, origin
from .store import JudgeError, Store, authorized, rewrite_urls
from zoj_judge_formats.prepared import CHECKER_PROTOCOL, BUNDLE_PROTOCOL, MAX_CHECKER_BYTES
from zoj_judge_formats.catalog import (
    CATALOG_CAPABILITY, CATALOG_ID, CATALOG_DIGEST, PROFILES,
    assert_assignment_profile, bundle_profile,
)
from zoj_judge_formats.snapshot_limits import MAX_SOURCE
from zoj_judge_formats.snapshot import INTERACTIVE


LOGGER = logging.getLogger(__name__)
EDITOR_PROTOCOL = "editor-execute-v1"
EDITOR_TOOL_BATCH_PROTOCOL = "editor-tool-batch-v1"
FINAL_STATUS = Literal["accepted", "wrong_answer", "compile_error", "runtime_error", "time_limit_exceeded",
                       "memory_limit_exceeded", "output_limit_exceeded", "system_error"]
NAME_PATTERN = r"^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$"
DIGEST_PATTERN = r"^[0-9a-f]{64}$"
ID = Annotated[str, RoutePath(pattern=NAME_PATTERN)]
Digest = Annotated[str, RoutePath(pattern=DIGEST_PATTERN)]
Capability = Annotated[str, Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$")]


def admin_session_permissions(settings: Settings, session: str) -> set[str]:
    try:
        with httpx.Client(timeout=httpx.Timeout(4, connect=2), trust_env=False) as client:
            response = client.post(
                settings.admin_identity_origin + "/api/internal/admin/judge-access",
                json={"session_token": session},
                headers={"Authorization": "Bearer " + settings.admin_secret.get_secret_value()},
            )
        body = response.json()
        if response.status_code in {401, 403}:
            error = body.get("error", {})
            if error.get("code") == "admin_client_unauthorized":
                raise JudgeError(503, "admin_identity_unavailable")
            raise HTTPException(response.status_code, error)
        permissions = body.get("data", {}).get("permissions")
        if response.status_code != 200 or not isinstance(permissions, list) or not all(isinstance(value, str) for value in permissions):
            raise JudgeError(503, "admin_identity_unavailable")
        return set(permissions)
    except (httpx.HTTPError, ValueError, AttributeError) as error:
        raise JudgeError(503, "admin_identity_unavailable") from error


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class ArtifactLookup(StrictModel):
    hashes: list[Annotated[str, Field(pattern=DIGEST_PATTERN)]] = Field(min_length=1, max_length=2102)


class JobSubmission(StrictModel):
    id: str = Field(pattern=NAME_PATTERN)
    assignment: dict
    required_capabilities: list[Capability] = Field(default_factory=list, max_length=20)
    queue: Literal["normal", "bulk"] = "normal"

    @field_validator("required_capabilities")
    @classmethod
    def sort_capabilities(cls, value):
        return sorted(set(value))


class NodeRequest(StrictModel):
    node_secret: str = Field(min_length=1, max_length=1024)


class RegisterRequest(NodeRequest):
    node_name: str = Field(min_length=1, max_length=120)
    total_slots: int = Field(default=10, ge=1, le=1024)
    agent_version: str = Field(default="0.1.0", max_length=64)
    execution_capabilities: list[Capability] = Field(default_factory=list, max_length=20)
    execution_revision: str | None = Field(default=None, min_length=1, max_length=128)
    catalog_id: str | None = Field(default=None, min_length=1, max_length=128)
    catalog_digest: str | None = Field(default=None, pattern=DIGEST_PATTERN)
    runtime_profile_ids: list[str] = Field(default_factory=list, max_length=32)

    @model_validator(mode="after")
    def catalog_registration(self):
        if self.catalog_id is None and self.catalog_digest is None and not self.runtime_profile_ids:
            if CATALOG_CAPABILITY in self.execution_capabilities:
                raise ValueError("A catalog capability requires a verified full catalog identity")
            return self
        if self.catalog_id != CATALOG_ID or self.catalog_digest != CATALOG_DIGEST:
            raise ValueError("runtime_catalog_mismatch")
        from zoj_judge_formats.catalog import INTERNAL_PROFILE_IDS
        known = {p["profile_id"] for p in PROFILES.values()} | set(INTERNAL_PROFILE_IDS)
        if not self.runtime_profile_ids or set(self.runtime_profile_ids) - known:
            raise ValueError("runtime_profile_mismatch")
        if CATALOG_CAPABILITY not in self.execution_capabilities:
            raise ValueError("The catalog capability is missing")
        self.runtime_profile_ids = sorted(set(self.runtime_profile_ids))
        return self


class HeartbeatRequest(NodeRequest):
    total_slots: int = Field(ge=1, le=1024)
    free_slots: int = Field(ge=0, le=1024)
    running_job_count: int = Field(ge=0, le=1024)
    agent_version: str | None = Field(default=None, max_length=64)

    @model_validator(mode="after")
    def capacity(self):
        if max(self.free_slots, self.running_job_count) > self.total_slots:
            raise ValueError("Invalid node capacity")
        return self


class ClaimRequest(NodeRequest):
    max_count: int = Field(default=1, ge=1, le=100)
    wait_seconds: float = Field(default=0, ge=0, le=60)
    job_ids: list[Annotated[str, Field(pattern=r"^[0-9a-f]{32}$")]] | None = Field(
        default=None, min_length=1, max_length=100,
        description="Allow only these global Core job IDs (judge_job_id), not service-local submission IDs.",
    )


class LeaseRequest(NodeRequest):
    lease_token: str = Field(min_length=1, max_length=128)


class CaseResult(BaseModel):
    model_config = ConfigDict(extra="allow", allow_inf_nan=False)
    index: int = Field(ge=1, le=1_000_000)
    final_status: FINAL_STATUS


class ProgressRequest(LeaseRequest):
    status: Literal["preparing", "judging"]
    progress_current: int | None = Field(default=None, ge=0, le=1_000_000)
    progress_total: int | None = Field(default=None, ge=0, le=1_000_000)
    progress_phase: Literal["tle_confirmation"] | None = None
    testcase_result: CaseResult | None = None
    testcase_results: list[CaseResult] | None = Field(default=None, max_length=10000)

    @model_validator(mode="after")
    def check_phase(self):
        if self.progress_phase and self.status != "judging":
            raise ValueError("Progress phase requires judging")
        return self


# Only numeric workload counters are retained. Never send these to a service
# as part of its verdict or expose them in the ordinary job list.
Metric = Annotated[int, Field(strict=True, ge=0, le=10**12)]


class JudgePerformance(StrictModel):
    elapsed_ms: Metric
    hydrate_ms: Metric
    compile_ms: Metric
    checker_prepare_ms: Metric
    suite_ms: Metric
    workers: Metric
    peak: Metric
    attempts: Metric
    memory_wait_ms: Metric
    memory_stalls: Metric
    reservation_mib: Metric
    budget_mib: Metric
    active_ms: Metric
    prepare_ms: Metric
    isolation_ms: Metric
    cpu_ms: Metric
    wall_ms: Metric
    checker_ms: Metric
    cleanup_ms: Metric
    fast_checks: Metric
    isolated_checks: Metric
    reused_templates: Metric
    lanes: list[tuple[Metric, Metric, Metric]] = Field(max_length=64)
    spans: list[tuple[Metric, Metric, Metric, Metric, Metric]] = Field(max_length=192)


class OperatorStream(StrictModel):
    size: int = Field(ge=0, le=2**53-1)
    data: str = Field(max_length=87384)


class OperatorCase(StrictModel):
    index: int = Field(ge=1, le=1_000_000)
    verdict: FINAL_STATUS
    runtime_ms: int | None = Field(default=None, ge=0)
    memory_kb: int | None = Field(default=None, ge=0)
    attempts: int = Field(ge=1, le=100)
    detail: str | None = Field(default=None, max_length=512)
    timeout_origin: str | None = Field(default=None, max_length=32)
    cpu_runtime_ms: int | None = Field(default=None, ge=0)
    wall_runtime_ms: int | None = Field(default=None, ge=0)
    cpu_limit_ms: int | None = Field(default=None, ge=0)
    wall_limit_ms: int | None = Field(default=None, ge=0)
    out: OperatorStream | None = None
    stdin: OperatorStream | None = Field(default=None, alias="in")


class ResultRequest(LeaseRequest):
    operator_cases: list[OperatorCase] | None = Field(default=None, max_length=10000)
    performance: JudgePerformance | None = None
    final_status: FINAL_STATUS
    compile_message: str | None = None
    judge_message: str | None = None
    failed_testcase_order: int | None = Field(default=None, ge=1, le=1_000_000)
    runtime_ms: int | None = Field(default=None, ge=0)
    memory_kb: int | None = Field(default=None, ge=0)
    testcase_results: list[CaseResult] | None = Field(default=None, max_length=10000)


class LogEntry(StrictModel):
    level: str = Field(default="info", max_length=16)
    message: str = Field(max_length=8000)


class LogsRequest(NodeRequest):
    logs: list[LogEntry] = Field(max_length=300)


class PauseRequest(StrictModel):
    paused: bool


class NodeUpdateRequest(StrictModel):
    enabled: bool | None = None
    services: list[Service] | None = Field(default=None, max_length=len(SERVICES))

    @model_validator(mode="after")
    def validate_patch(self):
        if self.enabled is None and self.services is None:
            raise ValueError("Specify enabled or services")
        if self.services is not None and len(set(self.services)) != len(self.services):
            raise ValueError("Services must be unique")
        return self


def envelope(value):
    return {"data": value}


def validate_json(value):
    def reject_constant(_):
        raise ValueError("Nonfinite JSON")

    return json.loads(value, parse_constant=reject_constant)


async def read_bytes(request: Request, limit: int):
    content = bytearray()
    async for chunk in request.stream():
        if len(content) + len(chunk) > limit:
            raise JudgeError(413, "request_too_large")
        content.extend(chunk)
    return content


@asynccontextmanager
async def receive_file(request, directory, limit):
    with tempfile.NamedTemporaryFile(dir=directory, prefix="upload-", delete=False) as upload:
        path = Path(upload.name)
        try:
            size = 0
            sha256 = hashlib.sha256()
            async for chunk in request.stream():
                size += len(chunk)
                if size > limit:
                    raise JudgeError(413, "request_too_large")
                sha256.update(chunk)
                await asyncio.to_thread(upload.write, chunk)
            await asyncio.to_thread(upload.close)
            yield path, size, sha256.hexdigest()
        finally:
            path.unlink(missing_ok=True)


def assignment_artifacts(service, data, settings):
    assignment = data.assignment
    if any(k in assignment for k in ('compiled_checker','disk_bundle','checker_build_key','_interactor','operator_capture','_operator_log')) or data.id.startswith('zoj-internal-'):
        raise JudgeError(422,'reserved_assignment')
    try:
        assert_assignment_profile(assignment)
    except (ValueError, TypeError, KeyError) as error:
        raise JudgeError(422, "runtime_profile_mismatch") from error
    data.required_capabilities = sorted(set([*data.required_capabilities, CATALOG_CAPABILITY]))
    if any(key in assignment for key in ("judge_job_id", "lease_token")):
        raise JudgeError(422, "invalid_assignment")
    submission = assignment.get("submission")
    if not isinstance(submission, dict) or not isinstance(submission.get("submission_id"), str) or not submission["submission_id"]:
        raise JudgeError(422, "invalid_assignment")
    kind = assignment.get("task_type")
    if kind is not None:
        if (kind not in {EDITOR_PROTOCOL, EDITOR_TOOL_BATCH_PROTOCOL} or service not in {"editor", "contest"} or assignment.get("runtime") not in ("runtime", "renderer")
                or not isinstance(assignment.get("input_url"), str) or not isinstance(assignment.get("input_sha256"), str)
                or not re.fullmatch(DIGEST_PATTERN, assignment["input_sha256"])):
            raise JudgeError(422, "invalid_assignment")
        if assignment["runtime_profile_id"] != bundle_profile("editor-" + assignment["runtime"] + "-v2")["runtime_profile_id"]:
            raise JudgeError(422, "runtime_profile_mismatch")
        if "command_count" in assignment and (kind != EDITOR_TOOL_BATCH_PROTOCOL
                or type(assignment["command_count"]) is not int or not 1 <= assignment["command_count"] <= 4):
            raise JudgeError(422, "invalid_command_count")
        # An execution task must never be sent to a judge-only old agent.
        data.required_capabilities = sorted(set([*data.required_capabilities, EDITOR_PROTOCOL, kind]))
        if assignment["input_url"].startswith("artifact://") and assignment["input_url"].removeprefix("artifact://") != assignment["input_sha256"]:
            raise JudgeError(422, "invalid_assignment")
    elif not isinstance(submission.get("language"), str) or not isinstance(submission.get("source_code"), str):
        raise JudgeError(422, "invalid_assignment")
    else:
        # JSON and snapshot admissions share the executable-source byte limit.
        # Count UTF-8 bytes before saving or dispatching an unbuildable job.
        try:
            source_bytes = len(submission["source_code"].encode("utf-8"))
        except UnicodeError as error:
            raise JudgeError(422, "invalid_source_encoding") from error
        if source_bytes > MAX_SOURCE:
            raise JudgeError(413, "source_too_large")
    files = assignment.get("package_files") or []
    if not isinstance(files, list) or any(not isinstance(item, dict) for item in files):
        raise JudgeError(422, "invalid_assignment")
    actors = [item for item in files if item.get("role") == "interactor"]
    if actors:
        from zoj_judge_formats.catalog import runtime_profile_id
        if (kind is not None or assignment.get("reference_output") or len(actors) != 1
                or sum(item.get("role") == "checker" for item in files) != 1):
            raise JudgeError(422, "invalid_interactor")
        try:
            if actors[0].get("runtime_profile_id") != runtime_profile_id(actors[0].get("source_language")):
                raise ValueError()
        except (KeyError, TypeError, ValueError):
            raise JudgeError(422, "invalid_interactor_profile") from None
        data.required_capabilities = sorted(set([*data.required_capabilities, INTERACTIVE]))
    if assignment.get("reference_output_batch") is False:
        if assignment.get("reference_output") is True and (
                not isinstance(assignment.get("testcases"), list) or len(assignment["testcases"]) != 1):
            raise JudgeError(422, "invalid_reference_batch")
        # Explicit disabled DTO defaults must follow the original path, whose
        # Agent dispatch distinguishes presence of this field from absence.
        assignment.pop("reference_output_batch")
    if "reference_output_batch" in assignment:
        cases = assignment.get("testcases")
        if (assignment["reference_output_batch"] is not True or service != "editor" or kind is not None
                or assignment.get("reference_output") is not True or assignment.get("collect_all_results") is not True
                or submission.get("submission_kind") != "editor_verification"
                or not isinstance(cases, list) or not 1 <= len(cases) <= 4
                or any(not isinstance(case, dict) or type(case.get("display_order")) is not int
                       or case["display_order"] <= 0 for case in cases)
                or len({case["display_order"] for case in cases}) != len(cases)):
            raise JudgeError(422, "invalid_reference_batch")
        data.required_capabilities = sorted(set([*data.required_capabilities,
            "editor-reference-output-v1", "editor-reference-batch-v1", "editor-judge-full-v1"]))
    checksums = set()

    def check_url(value):
        if not isinstance(value, str):
            raise JudgeError(422, "invalid_artifact_url")
        if value.startswith("artifact://"):
            checksum = value.removeprefix("artifact://")
            if not re.fullmatch(DIGEST_PATTERN, checksum):
                raise JudgeError(422, "invalid_artifact_url")
            checksums.add(checksum)
        else:
            try:
                if origin(value, allow_path=True) not in settings.artifact_origins:
                    raise ValueError("Disabled artifact origin")
            except ValueError:
                raise JudgeError(422, "invalid_artifact_url") from None
        return value

    try:
        rewrite_urls(assignment, check_url)
        wire = json.dumps(data.model_dump(), ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()
    except (RecursionError, ValueError):
        raise JudgeError(422, "invalid_assignment") from None
    if len(wire) > settings.max_assignment_bytes:
        raise JudgeError(413, "request_too_large")
    return sorted(checksums)


def create_app(settings: Settings | None = None):
    settings = settings or Settings()
    store = Store(settings)
    incoming = settings.artifact_dir / "incoming"
    prepare_limit = {service: asyncio.Semaphore(2) for service in SERVICES}
    progress_limit = asyncio.Semaphore(4)
    result_limit = asyncio.Semaphore(1)

    @asynccontextmanager
    async def lifespan(_app):
        await asyncio.to_thread(store.initialize)

        async def maintain():
            delay = 60
            next_archive_scan = 0
            while True:
                await asyncio.sleep(delay)
                delay = 60
                try:
                    if await asyncio.to_thread(store.maintenance):
                        delay = 3
                    # A sustained staging cleanup must not starve HDD confirmations.
                    now = asyncio.get_running_loop().time()
                    if now >= next_archive_scan:
                        next_archive_scan = now + 60
                        await asyncio.to_thread(cold_cache.maintain, store)
                except (OSError, sqlite3.Error):
                    LOGGER.warning("Judge retention maintenance is unavailable")

        async def archive_expired():
            while True:
                delay = 60
                try:
                    if await asyncio.to_thread(archive.migrate, store):
                        delay = 1
                except Exception as exc:
                    # Never log PG error strings with bound data or private results.
                    LOGGER.error("Judge archive deferred (%s), originals retained", type(exc).__name__)
                await asyncio.sleep(delay)

        task = asyncio.create_task(maintain())
        archiver = asyncio.create_task(archive_expired()) if settings.archive_socket else None
        async def prepare():
            while True:
                await asyncio.sleep(.5)
                try:
                    await asyncio.to_thread(store.prepared.pump)
                except Exception:
                    LOGGER.exception('Prepared artifact worker is unavailable')
        # Separate Core bundle I/O from both agent leases and compiler slots.
        # Each pump reserves a different pending row under BEGIN IMMEDIATE.
        prepared_tasks = [asyncio.create_task(prepare()) for _ in range(2)]
        compiler = None
        if settings.core_checker_slots:
            from . import core_compiler
            compiler = asyncio.create_task(core_compiler.run(store))
        try:
            yield
        finally:
            if archiver:
                archiver.cancel()
                with suppress(asyncio.CancelledError):
                    await archiver
            if compiler:
                compiler.cancel()
                with suppress(asyncio.CancelledError):
                    await compiler
            for worker in prepared_tasks:
                worker.cancel()
            await asyncio.gather(*prepared_tasks, return_exceptions=True)
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task

    app = FastAPI(title="ZOJ Judge", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

    @app.middleware("http")
    async def private_responses(request, call_next):
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    @app.exception_handler(JudgeError)
    async def error(_request, failure):
        upload = getattr(_request.state, "verified_upload", None)
        if upload:
            # Recording the failure must never replace the original response.
            with suppress(sqlite3.Error):
                await asyncio.to_thread(record_upload, store, *upload, failure)
        return JSONResponse(status_code=failure.status, content={"error": {"code": failure.code, "message": failure.code}})

    @app.exception_handler(RequestValidationError)
    async def invalid(_request, _failure):
        return JSONResponse(status_code=422, content={"error": {"code": "invalid_request", "message": "Invalid judge request."}})

    @app.exception_handler(HTTPException)
    async def http_error(_request, failure):
        detail = failure.detail
        if not isinstance(detail, dict):
            detail = {"code": "invalid_request", "message": str(detail)}
        return JSONResponse(status_code=failure.status_code, content={"error": detail})

    def authenticate(request, expected):
        scheme, _, token = request.headers.get("authorization", "").partition(" ")
        if scheme.lower() != "bearer" or not authorized(token, expected):
            raise JudgeError(401, "service_unauthorized")

    def client(request, service):
        authenticate(request, settings.client_secrets.get(service))

    def administrator(request, *required):
        authenticate(request, settings.admin_secret)
        session = request.headers.get("x-core-admin-session", "")
        if not re.fullmatch(r"[A-Za-z0-9_-]{30,128}", session):
            raise JudgeError(401, "authentication_required")
        scopes = admin_session_permissions(settings, session)
        if not scopes.intersection(required):
            raise JudgeError(403, "service_permission_required")
        return scopes

    @app.get("/health")
    @app.get("/api/health")
    def health():
        try:
            with store.connect() as db:
                db.execute("SELECT service FROM queues LIMIT 1").fetchone()
        except sqlite3.Error:
            raise JudgeError(503, "judge_database_unavailable") from None
        return envelope({"service": "zoj-judge", "status": "ok"})

    @app.post("/api/judge/v1/{service}/jobs", status_code=202)
    async def submit(service: Service, request: Request):
        client(request, service)
        async with prepare_limit[service]:
            try:
                value = JobSubmission.model_validate(validate_json(await read_bytes(request, settings.max_assignment_bytes)))
            except (RecursionError, ValueError, ValidationError):
                raise JudgeError(422, "invalid_assignment") from None
            refs = assignment_artifacts(service, value, settings)
            actor_reference = reference_from_headers(service, request.headers)
            return envelope(await asyncio.to_thread(store.create, service, value, refs, actor_reference))

    @app.get("/api/judge/v1/contest/progress-history/{reference}")
    def contest_progress(reference: Annotated[str, RoutePath(pattern=r"^[a-f0-9-]{36}$")], request: Request):
        client(request, "contest")
        with store.connect() as db:
            db.execute("BEGIN")
            data = progress_history.contest_timeline(db, reference)
        if data is None and settings.archive_socket:
            data = archive.contest_timeline(store, reference)
        if data is None:
            raise JudgeError(404, "progress_not_found")
        return JSONResponse(envelope(data), headers={"Cache-Control": "private, no-store"})

    @app.get("/api/judge/v1/{service}/jobs/{job_id}")
    def job_status(service: Service, job_id: ID, request: Request):
        client(request, service)
        return envelope(store.status(service, job_id))

    @app.post('/api/judge/v1/{service}/prepared',status_code=202)
    async def warm_prepared(service: Service,request: Request,distribute: bool=True,
                            protect_until: int | None = Query(None, ge=0, le=4102444800)):
        client(request,service)
        try:
            value=JobSubmission.model_validate(validate_json(await read_bytes(request,settings.max_assignment_bytes)))
        except (ValueError,ValidationError):
            raise JudgeError(422,'invalid_assignment') from None
        assignment_artifacts(service,value,settings)
        if service != "contest" and protect_until is not None:
            raise JudgeError(403, "contest_only")
        return envelope(await asyncio.to_thread(store.prepared.warm,service,value.assignment,
                                               distribute=distribute,protect_until=protect_until))

    @app.post("/api/judge/v1/contest/prepared/{key}/protect")
    def protect_contest(key: Digest, request: Request, until: int = Query(..., ge=0, le=4102444800)):
        client(request, "contest")
        return envelope(store.prepared.protect(key, until))

    @app.get('/api/judge/v1/{service}/prepared/{key}')
    def prepared_status(service: Service,key: Digest,request: Request):
        client(request,service)
        return envelope(store.prepared.status(service,key))

    @app.get('/api/judge/v1/{service}/checkers/{key}')
    def checker_status(service:Service,key:Digest,request:Request):
        client(request,service)
        value=store.prepared.checker(service,key)
        if not value:raise JudgeError(404,'checker_not_available')
        return envelope(value)

    @app.get('/api/judge/v1/{service}/checkers/{key}/artifact')
    def checker_artifact(service:Service,key:Digest,request:Request):
        client(request,service)
        value=store.prepared.checker(service,key)
        if not value or value['state']!='ready':raise JudgeError(409,'checker_not_ready')
        with store.connect()as db:
            row=db.execute('SELECT service FROM prepared_checkers WHERE key=?',(key,)).fetchone()
        return FileResponse(store.artifact_path(row['service'],value['sha256']),media_type='application/zip')

    @app.delete("/api/judge/v1/{service}/jobs/{job_id}")
    def cancel_job(service: Service, job_id: ID, request: Request):
        client(request, service)
        return envelope(store.cancel(service, job_id))

    @app.get("/api/judge/v1/{service}/jobs/{job_id}/result")
    def job_result(service: Service, job_id: ID, request: Request):
        client(request, service)
        result = store.result(service, job_id)
        if isinstance(result, Path):
            if not result.is_file():
                raise JudgeError(404, "result_not_available")
            return FileResponse(result, media_type="application/json")
        return result

    @app.get("/api/judge/v1/{service}/capabilities")
    def capabilities(service: Service, request: Request):
        client(request, service)
        return envelope(store.capabilities(service))

    @app.get("/api/judge/v1/{service}/queue-status")
    def queue_status(service: Service, request: Request):
        client(request, service)
        return envelope(store.queue_status(service))

    def cache_operation(request):
        value = request.headers.get("X-ZOJ-Judge-Job-Id", "")
        return value if re.fullmatch(NAME_PATTERN, value) else None

    @app.post("/api/judge/v1/{service}/artifacts/lookup")
    async def lookup_artifacts(service: Service, request: Request):
        client(request, service)
        async with prepare_limit[service]:
            try:
                data = ArtifactLookup.model_validate_json(await read_bytes(request, 160 * 1024))
            except ValidationError:
                raise JudgeError(422, "invalid_artifact_list") from None
            found = await asyncio.to_thread(store.cached_artifacts, service, data.hashes, job_id=cache_operation(request))
            return envelope({"present": sorted(found), "snapshot_refs": service == "problems"})

    @app.put("/api/judge/v1/{service}/artifacts/{checksum}")
    async def upload_artifact(service: Service, checksum: Digest, request: Request):
        client(request, service)
        async with prepare_limit[service], receive_file(request, incoming, settings.max_artifact_bytes) as (path, size, checksum_actual):
            if checksum != checksum_actual:
                raise JudgeError(422, "artifact_checksum_invalid")
            return envelope(await asyncio.to_thread(store.store_artifact, service, checksum, path, size))

    @app.head("/api/judge/v1/{service}/artifacts/{checksum}")
    def check_artifact(service: Service, checksum: Digest, request: Request):
        client(request, service)
        store.artifact_exists(service, checksum, job_id=cache_operation(request))
        return Response(status_code=204)

    @app.post("/api/judge/v1/{service}/snapshots/{job_id}", status_code=202)
    async def submit_snapshot(service: Service, job_id: ID, request: Request):
        client(request, service)
        cancelled = await asyncio.to_thread(store.cancellation_status, service, job_id)
        if cancelled:
            return envelope(cancelled)
        from zoj_judge_formats.snapshot import assignment_from_snapshot

        actor_reference = reference_from_headers(service, request.headers)

        compact = service == "problems" and request.headers.get("X-ZOJ-Snapshot-Refs") == "1"

        def resolve_cached(hashes):
            present = store.cached_artifacts(service, hashes, job_id=job_id)
            if len(present) != len(hashes):
                raise JudgeError(409, "artifact_missing")
            return present

        def create_snapshot(path):
            cancelled = store.cancellation_status(service, job_id)
            if cancelled:
                return envelope(cancelled)
            def put_artifact(content: bytes):
                if len(content) > settings.max_artifact_bytes:
                    raise JudgeError(413, "request_too_large")
                checksum = hashlib.sha256(content).hexdigest()
                with tempfile.NamedTemporaryFile(dir=incoming, prefix="data-", delete=False) as upload:
                    target = Path(upload.name)
                    try:
                        upload.write(content)
                        upload.close()
                        store.store_artifact(service, checksum, target, len(content))
                    finally:
                        target.unlink(missing_ok=True)
                return checksum

            try:
                with path.open("rb") as source:
                    metadata = {}
                    assignment, required = assignment_from_snapshot(
                        source, job_id, put_artifact, metadata=metadata,
                        resolve_cached=resolve_cached if compact else None,
                    )
                if service == "problems":
                    # Keep log labels out of agent payloads and submission fingerprints.
                    number = request.headers.get("X-ZOJ-Problem-Number", "")
                    title = request.headers.get("X-ZOJ-Problem-Title", "")
                    if re.fullmatch(r"[1-9][0-9]{0,18}", number) and 0 < len(title) <= 1360:
                        project = hashlib.sha256(f"problems:{number}".encode()).hexdigest()[:32]
                        if project == assignment["problem"]["problem_id"]:
                            with suppress(ValueError, UnicodeError):
                                text = base64.b64decode(title, validate=True).decode("utf-8").strip()
                                if text:
                                    metadata["problem_label"] = (number, text[:255])
                value = JobSubmission(id=job_id, assignment=assignment, required_capabilities=required)
            except (BadZipFile, ValueError, UnicodeError, RecursionError):
                raise JudgeError(422, "invalid_snapshot") from None
            refs = assignment_artifacts(service, value, settings)
            return envelope(store.create(service, value, refs, actor_reference, **metadata))

        async with prepare_limit[service], receive_file(request, incoming, settings.max_artifact_bytes) as (path, _, _):
            return await asyncio.to_thread(create_snapshot, path)

    @app.post("/api/judge/v1/problems/package/validate")
    async def validate_package(request: Request):
        client(request, "problems")
        from zoj_judge_formats.problem_package import MAX_UPLOAD, package_spec

        def validate(path):
            with path.open("rb") as source:
                result=package_spec(source)
            try:
                store.prepared.warm_package(path,result)
            except Exception:
                LOGGER.exception('Problems package prewarm deferred')
            return result

        async with prepare_limit["problems"], receive_file(request, incoming, MAX_UPLOAD) as (path, _, _):
            return envelope(await asyncio.to_thread(validate, path))

    @app.get("/api/judge/v1/admin/stats")
    def admin_stats(request: Request):
        scopes = administrator(request, "judge.queue.view", "judge.server.view")
        stats = store.stats()
        if "judge.queue.view" not in scopes:
            stats["services"] = {}
        if "judge.server.view" not in scopes:
            stats["nodes"] = []
        return envelope(stats)

    @app.get("/api/judge/v1/admin/cache")
    def cached_packages(
        request: Request, service: Service | None = None,
        view: Literal["ready", "cold", "all", "checker", "evicted", "pending", "failed"] = "ready",
        q: Annotated[str, Query(max_length=128)] = "",
        page: Annotated[int, Query(ge=1, le=1000000)] = 1,
    ):
        administrator(request, "judge.queue.view")
        return envelope(cache_inventory.inventory(store, service=service, view=view, q=q, page=page))

    @app.get("/api/judge/v1/admin/cache/{service}/{key}")
    def cached_package_details(request: Request, service: Service, key: Digest):
        administrator(request, "judge.queue.view")
        return envelope(cache_inventory.details(store, service, key))

    @app.get("/api/judge/v1/admin/history")
    def admin_history(
        request: Request, service: Service | None = None,
        kind: Literal["all", "work", "judge", "tools", "checker", "bundle"] = "all",
        view: Literal["all", "active", "waiting", "completed", "failed", "cancelled"] = "all",
        node_id: Annotated[str, Query(pattern=NAME_PATTERN)] | None = None,
        job_id: Annotated[str, Query(pattern=r"^[0-9a-f]{32}$")] | None = None,
        q: Annotated[str, Query(pattern=r"^[A-Za-z0-9_.:-]{0,128}$")] = "",
        cursor: Annotated[str, Query(pattern=r"^[0-9]{1,18}(,[0-9]{1,18}){0,99}$", max_length=1900)] | None = None,
    ):
        administrator(request, "judge.queue.view")
        return envelope(history(store, service=service, kind=kind, view=view, node_id=node_id, q=q, cursor=cursor, job_id=job_id))

    @app.get("/api/judge/v1/admin/history/{uid}/inspection")
    def inspection(request: Request, uid: Annotated[str, RoutePath(pattern=r"^[a-f0-9]{32}$")],
                   case_index: Annotated[int | None, Query(ge=1,le=1_000_000)] = None):
        scopes = administrator(request, "judge.inspection.view")
        if "judge.queue.view" not in scopes:
            raise JudgeError(403, "service_permission_required")
        return JSONResponse(envelope(inspect_job(store, uid, case_index)), headers={"Cache-Control": "private, no-store"})

    @app.get("/api/judge/v1/admin/actions/lookup")
    def admin_action_targets(
        request: Request, q: Annotated[str, Query(max_length=254)] = "", service: Service | None = None,
        limit: Annotated[int, Query(ge=1, le=50)] = 20,
    ):
        scopes = administrator(request, "judge.server.update", "judge.job.cancel")
        return envelope(store.action_targets(
            q, limit, service, include_nodes="judge.server.update" in scopes, include_jobs="judge.job.cancel" in scopes,
        ))

    @app.put("/api/judge/v1/admin/queues/{service}")
    def admin_pause(service: Service, data: PauseRequest, request: Request):
        administrator(request, "judge.policy.update")
        return envelope(store.pause(service, data.paused))

    @app.put("/api/judge/v1/admin/nodes/{node_id}")
    def admin_update_node(node_id: ID, data: NodeUpdateRequest, request: Request):
        administrator(request, "judge.server.update")
        return envelope(store.update_node(node_id, data.enabled, data.services))

    @app.get("/api/judge/v1/admin/nodes/{node_id}/logs")
    def admin_node_logs(node_id: ID, request: Request, limit: Annotated[int, Query(ge=1, le=200)] = 200):
        administrator(request, "judge.server.view")
        return envelope(store.list_node_logs(node_id, limit))

    @app.delete("/api/judge/v1/admin/{service}/jobs/{job_id}")
    def admin_cancel(service: Service, job_id: ID, request: Request):
        administrator(request, "judge.job.cancel")
        job = store.cancel(service, job_id)
        return envelope({key: job[key] for key in ("id", "service", "status")})

    @app.post("/api/internal/judge/nodes/register")
    def register(data: RegisterRequest):
        return envelope(store.register(data))

    @app.post("/api/internal/judge/nodes/{node_id}/heartbeat")
    def heartbeat(node_id: ID, data: HeartbeatRequest):
        return envelope(store.heartbeat(node_id, data))

    @app.post("/api/internal/judge/nodes/{node_id}/logs")
    def node_logs(node_id: ID, data: LogsRequest):
        return envelope(store.record_logs(node_id, data))

    @app.post("/api/internal/judge/nodes/{node_id}/assignments:claim")
    async def claim(node_id: ID, data: ClaimRequest):
        loop = asyncio.get_running_loop()
        deadline = loop.time() + min(data.wait_seconds, settings.long_poll_limit_seconds)
        arguments = (node_id, data.node_secret, data.max_count)
        if data.job_ids is not None:
            arguments += (data.job_ids,)
        while True:
            jobs = await asyncio.to_thread(store.claim, *arguments)
            left = deadline - loop.time()
            if jobs or left <= 0:
                return envelope({"jobs": jobs})
            await asyncio.sleep(min(0.25, left))

    @app.get("/api/internal/judge/jobs/{job_id}/artifacts/{checksum}")
    def download(job_id: ID, checksum: Digest, ticket: Annotated[str, Query(pattern=DIGEST_PATTERN)]):
        source = store.download(job_id, checksum, ticket)
        if isinstance(source, packed.Member):
            return StreamingResponse(source.chunks(), media_type="application/octet-stream")
        return FileResponse(source, media_type="application/octet-stream")

    @app.post("/api/internal/judge/jobs/{job_id}/lease:renew")
    def renew(job_id: ID, data: LeaseRequest):
        return envelope(store.renew(job_id, data.node_secret, data.lease_token))

    @app.post("/api/internal/judge/jobs/{job_id}/progress")
    async def progress(job_id: ID, request: Request):
        async with progress_limit:
            try:
                data = ProgressRequest.model_validate(validate_json(await read_bytes(request, settings.max_result_bytes)))
            except (RecursionError, ValueError, ValidationError):
                raise JudgeError(422, "invalid_progress") from None
            return envelope(await asyncio.to_thread(store.progress, job_id, data))

    @app.post("/api/internal/judge/jobs/{job_id}/result")
    async def result(job_id: ID, request: Request):
        async with result_limit:
            wire = await read_bytes(request, settings.max_result_bytes)
            try:
                data = ResultRequest.model_validate(validate_json(wire))
            except (RecursionError, ValueError, ValidationError):
                raise JudgeError(422, "invalid_result") from None
            value = data.model_dump(exclude={"node_secret", "lease_token", "performance", "operator_cases"}, exclude_unset=True)
            captures = [case.model_dump(by_alias=True,exclude_none=True) for case in data.operator_cases or ()]
            timing = data.performance.model_dump() if data.performance else None
            if len(wire) <= settings.inline_result_bytes or (
                captures and len(json.dumps(value, ensure_ascii=False).encode()) <= settings.inline_result_bytes
            ):
                return envelope(await asyncio.to_thread(store.finish, job_id, data.node_secret, data.lease_token,
                                                         kind="judge", value=value, performance=timing, operator_cases=captures))

            def save_result():
                with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=incoming, prefix="result-", delete=False) as output:
                    path = Path(output.name)
                    try:
                        # Never persist the original agent request containing credentials.
                        json.dump({"result": value}, output, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
                        output.close()
                        with path.open("rb") as stored:
                            checksum = hashlib.file_digest(stored, "sha256").hexdigest()
                        return store.finish(job_id, data.node_secret, data.lease_token, kind="judge", value=None, performance=timing, operator_cases=captures,
                                            failed_orders=failures(value), raw_file=path, raw_size=path.stat().st_size, raw_fingerprint=checksum)
                    finally:
                        path.unlink(missing_ok=True)

            return envelope(await asyncio.to_thread(save_result))

    @app.post("/api/internal/judge/editor-tasks/{job_id}/result")
    async def editor_result(job_id: ID, request: Request):
        token = request.headers.get("x-judge-lease", "")
        secret = request.headers.get("x-judge-node-secret", "")
        credential = request.headers.get("x-judge-node-credential")
        try:
            if credential is not None:
                if len(credential) > 6144:
                    raise ValueError("Credential too long")
                secret = base64.b64decode(credential, altchars=b"-_", validate=True).decode()
        except (ValueError, UnicodeError):
            raise JudgeError(403, "node_secret_invalid") from None
        if not 1 <= len(token) <= 128 or not 1 <= len(secret) <= 1024:
            raise JudgeError(403, "node_secret_invalid")

        def verify():
            with store.connect() as db:
                row = store.leased(db, job_id, secret, token, finished=True)
                if row["kind"] not in {EDITOR_PROTOCOL, EDITOR_TOOL_BATCH_PROTOCOL}:
                    raise JudgeError(409, "job_kind_conflict")
                return row["kind"], row["attempts"]

        editor_kind, attempt = await asyncio.to_thread(verify)
        request.state.verified_upload = (job_id, attempt)

        def save_result(path, size, checksum):
            try:
                value = validate_json(path.read_bytes())
                if not isinstance(value, dict) or set(value) not in ({"result"}, {"error"}):
                    raise ValueError("Expected one result or error")
                if "error" in value:
                    message = value["error"]
                    if not isinstance(message, str) or not 1 <= len(message) <= 4000:
                        raise ValueError("Invalid task error")
                    return store.finish(job_id, secret, token, kind=editor_kind, value=None, error=message)
                result = value["result"]
                if not isinstance(result, dict):
                    raise ValueError("Invalid task result")
            except (ValueError, RecursionError):
                raise JudgeError(422, "invalid_editor_result") from None
            return store.finish(job_id, secret, token, kind=editor_kind,
                                value=result if size <= settings.inline_result_bytes else None,
                                raw_file=path if size > settings.inline_result_bytes else None,
                                raw_size=size if size > settings.inline_result_bytes else 0,
                                raw_fingerprint=checksum if size > settings.inline_result_bytes else None)

        async with result_limit, receive_file(request, incoming, settings.max_result_bytes) as (path, size, checksum):
            return envelope(await asyncio.to_thread(save_result, path, size, checksum))

    @app.post('/api/internal/judge/checker-builds/{job_id}/result')
    async def checker_build_result(job_id: ID,request: Request):
        token=request.headers.get('x-judge-lease','')
        credential=request.headers.get('x-judge-node-credential','')
        try:
            if len(credential)>6144:raise ValueError('credential too long')
            secret=base64.b64decode(credential,altchars=b'-_',validate=True).decode()
            if not 1<=len(secret)<=1024 or not 1<=len(token)<=128:raise ValueError('invalid credential')
        except (ValueError,UnicodeError):
            raise JudgeError(403,'node_secret_invalid') from None
        with store.connect() as db:
            row=store.leased(db,job_id,secret,token,finished=True)
            if row['kind']!=CHECKER_PROTOCOL:raise JudgeError(409,'job_kind_conflict')
        request.state.verified_upload = (job_id, row['attempts'])
        if request.headers.get('content-type')=='application/json':
            value=validate_json(await read_bytes(request,4096))
            error=value.get('error') if isinstance(value,dict) else None
            if not isinstance(error,str) or not 1<=len(error)<=2048:raise JudgeError(422,'invalid_checker_result')
            return envelope(await asyncio.to_thread(store.prepared.complete_checker,job_id,secret,token,error=error))
        async with result_limit,receive_file(request,incoming,MAX_CHECKER_BYTES) as (path,size,checksum):
            try:
                return envelope(await asyncio.to_thread(store.prepared.complete_checker,job_id,secret,token,
                                                       path=path,size=size,checksum=checksum))
            except (ValueError,KeyError,TypeError,BadZipFile,RecursionError):
                raise JudgeError(422,'invalid_checker_package') from None

    @app.post('/api/internal/judge/prepared-bundles/{job_id}/result')
    async def bundle_ready_result(job_id: ID,request: Request):
        value=validate_json(await read_bytes(request,4096))
        if not isinstance(value,dict) or type(value.get('ready')) is not bool:raise JudgeError(422,'invalid_bundle_result')
        try:
            lease=LeaseRequest.model_validate({k:v for k,v in value.items() if k!='ready'})
        except ValidationError:
            raise JudgeError(422,'invalid_bundle_result') from None
        return envelope(await asyncio.to_thread(store.finish,job_id,lease.node_secret,lease.lease_token,
            kind=BUNDLE_PROTOCOL,value={'ready':value['ready']}))

    return app


app = create_app()

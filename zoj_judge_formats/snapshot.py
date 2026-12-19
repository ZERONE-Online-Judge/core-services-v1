"""Convert a verified Editor-style snapshot to a judge-agent assignment."""
import hashlib
import re
import stat
import zipfile
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .languages import LANGUAGES
from .zip_safety import preflight_zip
from .catalog import CATALOG_CAPABILITY, CATALOG_ID, CATALOG_DIGEST, profile_for_language, runtime_profile_id
from .limits import agent_problem
from .problem_package import ResourceLimit
from .snapshot_limits import MAX_CONTENT, MAX_DATA_FILE, MAX_ENTRIES, MAX_MANIFEST, MAX_SOURCE

INTERACTIVE = "zoj-judge-interactive-v1"
HASH = r"^[a-f0-9]{64}$"


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Source(Strict):
    name: str = Field(min_length=1, max_length=150)
    language: str
    sha256: str = Field(pattern=HASH)

    @field_validator("language")
    @classmethod
    def active_language(cls, value):
        profile_for_language(value)
        return value


class Case(Strict):
    index: int = Field(ge=1, le=1000000)
    input_sha: str = Field(pattern=HASH)
    answer_sha: str = Field(pattern=HASH)
    time_limit_ms_override: int | None = Field(default=None, ge=100, le=10000)
    memory_limit_mb_override: int | None = Field(default=None, ge=16, le=1024)

    def limits(self):
        return self.model_dump(include={"time_limit_ms_override", "memory_limit_mb_override"}, exclude_none=True)


class Resource(Strict):
    name: str = Field(min_length=1, max_length=150)
    role: Literal["checker", "interactor", "package-resource"]
    sha256: str = Field(pattern=HASH)
    source_language: str | None = None
    runtime_profile_id: str | None = None

    @field_validator("runtime_profile_id")
    @classmethod
    def active_checker_profile(cls, value, info):
        language = info.data.get("source_language")
        if info.data.get("role") in {"checker", "interactor"} and (not language or value != runtime_profile_id(language)):
            raise ValueError("Checker runtime profile is missing or mismatched")
        return value

    @field_validator("name")
    @classmethod
    def safe_name(cls, value):
        if value in {".", ".."} or any(c in value for c in ("/", "\\")) or any(ord(c) < 32 for c in value):
            raise ValueError("Unsafe resource filename")
        return value


class Snapshot(Strict):
    format: Literal["zoj-editor-judge-v1"]
    operation_id: str = Field(pattern=r"^[a-f0-9]{32}$")
    project_id: str = Field(pattern=r"^[a-f0-9]{32}$")
    context_hash: str = Field(pattern=HASH)
    catalog_id: Literal[CATALOG_ID]
    catalog_digest: Literal[CATALOG_DIGEST]
    runtime_profile_id: str
    source: Source
    time_limit_ms: int = Field(ge=100, le=15000)
    memory_limit_mb: int = Field(ge=4, le=1024)
    collect_all_results: bool = False
    scoring_mode: Literal["icpc", "ioi"] = "icpc"
    reference_output: bool = False
    reference_output_batch: bool = False
    language_resource_limits: dict[str, ResourceLimit] = Field(default_factory=dict, max_length=len(LANGUAGES))

    @field_validator("language_resource_limits")
    @classmethod
    def known_limit_languages(cls, value):
        if set(value) - set(LANGUAGES):
            raise ValueError("Unknown language resource limits")
        return value

    testcases: list[Case] = Field(min_length=1, max_length=1000)
    resources: list[Resource] = Field(min_length=1, max_length=100)


def assignment_from_snapshot(source, expected_id, put_artifact, *, metadata=None, resolve_cached=None):
    source.seek(0, 2)
    size = source.tell()
    if size > MAX_CONTENT:
        raise ValueError("Snapshot exceeds 512MiB")
    source.seek(0)
    try:
        preflight_zip(source, max_entries=MAX_ENTRIES,
                      max_directory_bytes=MAX_ENTRIES * 512)
        with zipfile.ZipFile(source) as archive:
            entries = archive.infolist()
            names = {entry.filename for entry in entries}
            if len(entries) > MAX_ENTRIES or len(names) != len(entries) or sum(entry.file_size for entry in entries) > MAX_CONTENT:
                raise ValueError("Invalid snapshot file list")
            for entry in entries:
                mode = stat.S_IFMT(entry.external_attr >> 16)
                if entry.flag_bits & 1 or mode not in {0, stat.S_IFREG} or entry.compress_type not in {zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED}:
                    raise ValueError("Invalid snapshot file entry")
                if entry.filename != "manifest.json" and not re.fullmatch(r"blobs/[a-f0-9]{64}", entry.filename):
                    raise ValueError("Invalid snapshot path")
            if archive.getinfo("manifest.json").file_size > MAX_MANIFEST:
                raise ValueError("Snapshot manifest too large")
            snapshot = Snapshot.model_validate_json(archive.read("manifest.json"))
            if snapshot.runtime_profile_id != runtime_profile_id(snapshot.source.language):
                raise ValueError("Source runtime profile is missing or mismatched")
            for resource in snapshot.resources:
                if resource.role in {"checker", "interactor"} and (not resource.source_language or resource.runtime_profile_id != runtime_profile_id(resource.source_language)):
                    raise ValueError("Checker runtime profile is missing or mismatched")
            if snapshot.operation_id != expected_id or len({case.index for case in snapshot.testcases}) != len(snapshot.testcases):
                raise ValueError("Snapshot operation or case IDs are invalid")
            if len({item.name for item in snapshot.resources}) != len(snapshot.resources) or sum(item.role == "checker" for item in snapshot.resources) != 1:
                raise ValueError("Snapshot requires exactly one checker and unique names")
            actors = sum(item.role == "interactor" for item in snapshot.resources)
            if actors > 1 or (actors and snapshot.reference_output):
                raise ValueError("Interactive snapshots require a single interactor and a normal judge run")
            if snapshot.scoring_mode == "ioi" and not snapshot.collect_all_results:
                raise ValueError("IOI judge requires full case results")
            if snapshot.reference_output_batch and not snapshot.reference_output:
                raise ValueError("Reference batch requires reference output")
            if snapshot.reference_output and (not snapshot.collect_all_results or not 1 <= len(snapshot.testcases) <= (4 if snapshot.reference_output_batch else 1)):
                raise ValueError("Reference output requires bounded cases with full results")
            tests = {value for case in snapshot.testcases for value in (case.input_sha, case.answer_sha)}
            hashes = tests | {snapshot.source.sha256, *(item.sha256 for item in snapshot.resources)}
            expected = {"manifest.json", *("blobs/" + sha for sha in hashes)}
            if names - expected or "blobs/" + snapshot.source.sha256 not in names or len(expected) > MAX_ENTRIES:
                raise ValueError("Snapshot files do not match its manifest")
            omitted = {name[6:] for name in expected - names}
            if omitted:
                if resolve_cached is None:
                    raise ValueError("Snapshot files do not match its manifest")
                sizes = resolve_cached(omitted)
                if (set(sizes) != omitted or any(not 0 <= n <= MAX_DATA_FILE for n in sizes.values())
                        or sum(sizes.values()) + sum(entry.file_size for entry in entries) > MAX_CONTENT):
                    raise ValueError("Invalid referenced snapshot files")
            code = ""
            for sha in sorted(hashes - omitted):
                entry = archive.getinfo("blobs/" + sha)
                limit = MAX_SOURCE if sha == snapshot.source.sha256 else MAX_DATA_FILE
                if entry.file_size > limit:
                    raise ValueError("Snapshot file exceeds the size limit")
                content = archive.read(entry)
                if hashlib.sha256(content).hexdigest() != sha:
                    raise ValueError("Snapshot content checksum mismatch")
                if sha == snapshot.source.sha256:
                    code = content.decode("utf-8-sig")
                if sha in tests or any(item.sha256 == sha for item in snapshot.resources):
                    if put_artifact(content) != sha:
                        raise ValueError("Snapshot artifact checksum mismatch")
    except (KeyError, OSError, zipfile.BadZipFile, RuntimeError, NotImplementedError) as error:
        raise ValueError("Invalid snapshot archive") from error

    if metadata is not None:
        metadata["solution_name"] = snapshot.source.name
    problem = agent_problem({
        "problem_id": snapshot.project_id, "time_limit_ms": snapshot.time_limit_ms,
        "memory_limit_mb": snapshot.memory_limit_mb, "language_resource_limits": snapshot.language_resource_limits,
    })
    capabilities = [CATALOG_CAPABILITY]
    if actors:
        capabilities.append(INTERACTIVE)
    if snapshot.source.language in {"python311", "pypy3", "kotlin"}:
        capabilities.append("judge-zoj-runtime-v1")
    if snapshot.collect_all_results:
        capabilities.append("editor-judge-full-v1")
    if snapshot.scoring_mode == "ioi":
        capabilities.append("zoj-judge-subtasks-v1")
    if snapshot.reference_output:
        capabilities.append("editor-reference-output-v1")
    if snapshot.reference_output_batch:
        capabilities.append("editor-reference-batch-v1")
    return {
        "catalog_id": snapshot.catalog_id, "catalog_digest": snapshot.catalog_digest,
        "runtime_profile_id": snapshot.runtime_profile_id,
        "submission": {"submission_id": expected_id, "submission_kind": "editor_verification",
                       "language": snapshot.source.language, "source_code": code},
        "problem": problem, "collect_all_results": snapshot.collect_all_results,
        "scoring_mode": snapshot.scoring_mode, "reference_output": snapshot.reference_output,
        **({"reference_output_batch": True} if snapshot.reference_output_batch else {}),
        "testcases": [{"display_order": case.index, "input_url": f"artifact://{case.input_sha}",
                       "output_url": f"artifact://{case.answer_sha}", "input_storage_key": case.input_sha,
                       "output_storage_key": case.answer_sha, **case.limits()}
                      for case in sorted(snapshot.testcases, key=lambda item: item.index)],
        "package_files": [{"asset_id": item.sha256, "original_filename": item.name, "role": item.role,
                           "storage_key": item.sha256, "url": f"artifact://{item.sha256}",
                           **({"source_language": item.source_language, "runtime_profile_id": item.runtime_profile_id} if item.role in {"checker", "interactor"} else {})} for item in snapshot.resources],
    }, capabilities

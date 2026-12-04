"""Validate ZOJ problem packages and derive the public judge specification."""
import codecs
import hashlib
import json
import re
import stat
import struct
import zipfile
import zlib
from contextlib import contextmanager
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, ValidationError, field_validator, model_serializer

from .errors import FormatError
from .languages import LANGUAGES, ProblemStatements, ProgrammingLanguages, validate_statement_fields
from .catalog import CATALOG_ID, CATALOG_DIGEST, profile_for_language, runtime_profile_id
from .subtasks import Subtask, normalize_subtasks
from .snapshot_limits import MAX_DATA_FILE


MAX_UPLOAD = 2 * 1024**3
MAX_UNPACKED = 2 * 1024 * 1024 * 1024
MAX_FILE = MAX_DATA_FILE
MAX_PACKAGE_WORKLOAD = MAX_UNPACKED
MAX_MANIFEST = 8 * 1024 * 1024
MAX_ENTRIES = 20_000
CHUNK = 1024 * 1024
PACKAGE_ROLES = {'main-solution', 'brute-solution', 'wrong-solution', 'checker', 'validator',
                 'generator', 'manual-input', 'test-script', 'package-resource', 'interactor'}
VERIFICATION_KINDS = {'accepted', 'wrong_answer', 'time_limit_exceeded', 'memory_limit_exceeded'}


def invalid(message: str):
    return FormatError(422, 'problem_archive_invalid', message)


class ArchiveModel(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)


class ResourceLimit(ArchiveModel):
    disable_auto_adjustment: bool = False

    @model_serializer(mode="wrap")
    def serialize(self, handler):
        value=handler(self)
        if not self.disable_auto_adjustment: value.pop("disable_auto_adjustment", None)
        return value

    time_limit_ms: StrictInt | None = Field(default=None, ge=100, le=10000)
    memory_limit_mb: StrictInt | None = Field(default=None, ge=16, le=1024)


class ArchiveProblem(ProblemStatements, ProgrammingLanguages, ArchiveModel):
    catalog_id: Literal[CATALOG_ID] | None = None
    catalog_digest: Literal[CATALOG_DIGEST] | None = None
    problem_code: str = Field(min_length=1, max_length=16)
    title: str = Field(min_length=1, max_length=255)
    statement: str = Field(max_length=4 * 1024 * 1024)
    editorial: str = Field(default='', max_length=4 * 1024 * 1024)
    # Include Editor base limits without rejecting older 100ms packages.
    time_limit_ms: StrictInt = Field(ge=100, le=15000)
    memory_limit_mb: StrictInt = Field(ge=4, le=1024)
    language_resource_limits: dict[str, ResourceLimit] = Field(default_factory=dict, max_length=len(LANGUAGES))
    display_order: StrictInt = Field(ge=1, le=1_000_000)

    @field_validator('language_resource_limits')
    @classmethod
    def known_languages(cls, value):
        if set(value) - set(LANGUAGES):
            raise ValueError('Unknown language')
        return value


class ArchiveFile(ArchiveModel):
    path: str = Field(min_length=1, max_length=240)
    size: StrictInt = Field(ge=0, le=MAX_FILE)
    sha256: str = Field(pattern=r'^[0-9a-f]{64}$')


class ArchiveAsset(ArchiveModel):
    id: str = Field(pattern=r'^asset-[0-9]+$', max_length=32)
    file: str = Field(max_length=240)
    original_filename: str = Field(min_length=1, max_length=255)
    mime_type: str = Field(min_length=1, max_length=120)
    category: str = Field(max_length=80)
    source_language: str | None = None
    runtime_profile_id: str | None = None
    asset_status: str = Field(default='active', min_length=1, max_length=32)
    created_at: str = Field(max_length=40)

    @field_validator('source_language')
    @classmethod
    def active_source_language(cls, value):
        if value is not None:
            profile_for_language(value)
        return value

    @field_validator('runtime_profile_id')
    @classmethod
    def source_profile(cls, value, info):
        if value is not None and value != runtime_profile_id(info.data.get('source_language')):
            raise ValueError('Asset runtime profile does not match its language')
        return value

    @field_validator('original_filename')
    @classmethod
    def filename(cls, value):
        if value in {'.', '..'} or any(ord(c) < 32 or c in '/\\' for c in value):
            raise ValueError('Invalid filename')
        return value

    @field_validator('created_at')
    @classmethod
    def valid_date(cls, value):
        from datetime import datetime
        datetime.fromisoformat(value)
        return value

    @field_validator('category')
    @classmethod
    def category_allowed(cls, value):
        if value not in {'assets', 'editorial-assets'} and value not in {f'package-files/{r}' for r in PACKAGE_ROLES} and value not in {f'verification-solutions/{k}' for k in VERIFICATION_KINDS}:
            raise ValueError('Unknown asset category')
        return value


class ArchiveCase(ArchiveModel):
    display_order: StrictInt = Field(ge=1, le=1_000_000)
    input: str = Field(max_length=240)
    output: str = Field(max_length=240)
    time_limit_ms_override: StrictInt | None = Field(default=None, ge=100, le=10000)
    memory_limit_mb_override: StrictInt | None = Field(default=None, ge=16, le=1024)


class ArchiveSet(ArchiveModel):
    version: StrictInt = Field(ge=1, le=1_000_000)
    is_active: bool
    testcases: list[ArchiveCase] = Field(max_length=10000)
    subtasks: list[Subtask] = Field(default_factory=list, max_length=100)

    @model_serializer(mode="wrap")
    def serialize(self, handler):
        value = handler(self)
        if not self.subtasks:
            value.pop("subtasks", None)
        return value


class Manifest(ArchiveModel):
    format: Literal['zoj-problem']
    version: Literal[1]
    problem: ArchiveProblem
    assets: list[ArchiveAsset] = Field(max_length=10000)
    testcase_sets: list[ArchiveSet] = Field(max_length=1000)
    files: list[ArchiveFile] = Field(max_length=MAX_ENTRIES - 1)


def problem_document_texts(problem):
    return [problem.statement, problem.editorial,
            *(item.statement for item in problem.statement_translations.values()),
            *problem.editorial_translations.values()]


def _safe_zip_path(name: str):
    if not name or len(name) > 240 or name.startswith('/') or '\\' in name or ':' in name or any(ord(c) < 32 for c in name):
        raise invalid('압축 파일에 허용되지 않는 경로가 있습니다.')
    if any(part in {'', '.', '..'} for part in name.split('/')):
        raise invalid('압축 파일 경로는 상위 폴더를 참조할 수 없습니다.')


def _unique_json(pairs):
    data = {}
    for key, value in pairs:
        if key in data:
            raise ValueError('Duplicate manifest field')
        data[key] = value
    return data


def _validate_references(manifest: Manifest):
    validate_statement_fields(manifest.problem.default_statement_language,
        manifest.problem.statement_translations, manifest.problem.editorial_translations)
    files = {file.path: file for file in manifest.files}
    asset_ids = [asset.id for asset in manifest.assets]
    versions = [item.version for item in manifest.testcase_sets]
    if sum(len(item.testcases) for item in manifest.testcase_sets) > 10000:
        raise invalid('테스트케이스는 전체 10,000개 이하만 지원합니다.')
    if len(set(asset_ids)) != len(asset_ids) or len(set(versions)) != len(versions) or sum(item.is_active for item in manifest.testcase_sets) > 1:
        raise invalid('첨부 파일 ID, 테스트케이스 버전 또는 활성 상태가 중복되었습니다.')
    referenced = {asset.file for asset in manifest.assets}
    for item in manifest.testcase_sets:
        orders = [case.display_order for case in item.testcases]
        normalize_subtasks([group.model_dump() for group in item.subtasks], orders)
        if len(set(orders)) != len(orders):
            raise invalid('한 테스트케이스 버전에 중복된 순서가 있습니다.')
        for case in item.testcases:
            referenced.update([case.input, case.output])
    if referenced != set(files):
        raise invalid('문제에 연결되지 않았거나 누락된 파일이 있습니다.')
    for text in problem_document_texts(manifest.problem):
        if set(re.findall(r'asset://([A-Za-z0-9-]+)', text)) - set(asset_ids):
            raise invalid('지문이나 해설에 누락된 첨부 파일 참조가 있습니다.')


@contextmanager
def read_archive(source):
    """Validate the complete archive before creating any rows or objects."""
    archive = None
    try:
        source.seek(0, 2)
        if source.tell() > MAX_UPLOAD:
            raise FormatError(413, 'problem_archive_too_large', '문제 ZIP은 2 GiB 이하만 지원합니다.')
        # Reject oversized directories before zipfile allocates per-entry objects.
        source.seek(max(0, source.tell() - 65557))
        trailer = source.read()
        end = trailer.rfind(b'PK\x05\x06')
        if end < 0 or len(trailer) - end < 22:
            raise invalid('ZIP 종료 정보가 없습니다.')
        _, disk, directory_disk, disk_entries, entries_count, directory_size, _, comment_size = struct.unpack('<4s4H2LH', trailer[end:end + 22])
        if disk or directory_disk or disk_entries != entries_count or entries_count > MAX_ENTRIES or directory_size > MAX_ENTRIES * 1024 or len(trailer) - end != 22 + comment_size:
            raise invalid('ZIP 파일 목록이 한도를 초과하거나 형식이 올바르지 않습니다.')
        source.seek(0)
        archive = zipfile.ZipFile(source)
        entries = archive.infolist()
        if len(entries) > MAX_ENTRIES:
            raise invalid('ZIP의 파일 수가 허용 한도를 초과했습니다.')
        names = set()
        total = 0
        for info in entries:
            _safe_zip_path(info.filename)
            mode = info.external_attr >> 16
            if info.filename in names or info.is_dir() or stat.S_ISLNK(mode) or (stat.S_IFMT(mode) not in {0, stat.S_IFREG}):
                raise invalid('중복 파일·디렉터리·특수 파일은 허용하지 않습니다.')
            if info.flag_bits & 1 or info.compress_type not in {zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED}:
                raise invalid('암호화 또는 지원하지 않는 방식의 ZIP입니다.')
            if info.file_size > (MAX_MANIFEST if info.filename == 'manifest.json' else MAX_FILE):
                raise invalid('개별 파일 크기 한도를 초과했습니다.')
            total += info.file_size
            if total > MAX_UNPACKED:
                raise invalid('압축 해제 후 전체 크기는 2 GiB 이하만 지원합니다.')
            names.add(info.filename)
        if 'manifest.json' not in names:
            raise invalid('ZOJ 문제 ZIP이 아닙니다. manifest.json이 필요합니다.')
        raw = json.loads(archive.read('manifest.json'), object_pairs_hook=_unique_json)
        if isinstance(raw, dict) and (raw.get('format') != 'zoj-problem' or type(raw.get('version')) is not int or raw.get('version') != 1):
            raise invalid('지원하지 않는 문제 ZIP 형식 또는 버전입니다.')
        manifest = Manifest.model_validate(raw)
        files = {file.path: file for file in manifest.files}
        if len(files) != len(manifest.files) or names != {'manifest.json', *files}:
            raise invalid('파일 목록과 ZIP 내용이 일치하지 않습니다.')
        _validate_references(manifest)
        for name, file in files.items():
            if archive.getinfo(name).file_size != file.size:
                raise invalid('파일 크기가 파일 목록과 일치하지 않습니다.')
            digest = hashlib.sha256()
            size = 0
            with archive.open(name) as content:
                while chunk := content.read(CHUNK):
                    size += len(chunk)
                    if size > file.size:
                        raise invalid('파일이 선언된 크기를 초과했습니다.')
                    digest.update(chunk)
            if size != file.size or digest.hexdigest() != file.sha256:
                raise invalid('파일이 손상되었거나 무결성 검사에 실패했습니다.')
        yield archive, manifest
    except (zipfile.BadZipFile, UnicodeError, ValueError, ValidationError, KeyError, NotImplementedError, RuntimeError, OverflowError, zlib.error, EOFError, RecursionError) as error:
        raise invalid('문제 ZIP이 손상되었거나 형식이 올바르지 않습니다.') from error
    finally:
        if archive:
            archive.close()


def _editor_build_resources(archive, assets, files):
    """Select execution files without discarding Editor's archived project data.

    Reexports may rename ZIP paths, so connect the validated Editor file
    references to current manifest files by name, hash and size, not the
    snapshot's historical blob paths. Legacy packages have no such metadata.
    """
    metadata = [asset for asset in assets if asset.original_filename == "editor-project.json"
                and asset.category == "package-files/package-resource"]
    if not metadata:
        return None
    error = FormatError(422, "problems_editor_metadata_invalid", "Editor 실행 자료 정보가 올바르지 않거나 ZIP 파일과 일치하지 않습니다.")
    if len(metadata) != 1:
        raise error
    try:
        value = json.loads(archive.read(metadata[0].file), object_pairs_hook=_unique_json)
        if not isinstance(value, dict) or value.get("format") != "zoj-editor-source-v1":
            raise ValueError("Invalid Editor snapshot")
        document = value.get("document")
        sources = document.get("files") if isinstance(document, dict) else None
        if not isinstance(sources, dict) or len(sources) > 10000:
            raise ValueError("Invalid Editor file list")
        known = {(file.sha256, file.size) for file in files.values()}
        selected = set()
        for name, source in sources.items():
            if (not isinstance(name, str) or not re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}", name)
                    or ".." in name or not isinstance(source, dict) or source.get("name") != name
                    or source.get("kind") not in {"source", "resource", "aux", "statement"}
                    or not isinstance(source.get("sha256"), str)
                    or not re.fullmatch(r"[0-9a-f]{64}", source["sha256"])
                    or type(source.get("size")) is not int or not 0 <= source["size"] <= MAX_FILE
                    or (source["sha256"], source["size"]) not in known
                    or (source.get("attach_to_build") is not None and type(source["attach_to_build"]) is not bool)):
                raise ValueError("Invalid Editor file reference")
            if source["kind"] == "resource" or source["kind"] == "aux" and source.get("attach_to_build") is not False:
                selected.add((name, source["sha256"]))
        available = {(asset.original_filename, files[asset.file].sha256) for asset in assets
                     if asset.category in {"package-files/package-resource", "package-files/checker"}}
        if not selected <= available:
            raise ValueError("Missing Editor execution resource")
        return selected
    except (UnicodeError, ValueError, TypeError, RecursionError) as exc:
        raise error from exc


def package_spec(source):
    with read_archive(source) as (archive, manifest):
        active = next((item for item in manifest.testcase_sets if item.is_active), None)
        assets = [asset for asset in manifest.assets if asset.asset_status == "active"]
        checkers = [asset for asset in assets if asset.category == "package-files/checker"]
        if not active or not active.testcases or len(checkers) != 1:
            raise FormatError(422, "problems_tests_required", "활성 테스트와 채점기(checker) 하나가 필요합니다.")
        if len(active.testcases) > 1000:
            raise FormatError(422, "problems_too_many_tests", "현재 채점 연동은 활성 테스트를 최대 1,000개까지 지원합니다.")
        if any(asset.category == "package-files/interactor" for asset in assets):
            raise FormatError(422, "problems_interactive_unsupported", "현재 문제집은 표준 입출력 문제를 지원합니다.")

        problem = manifest.problem
        if not problem.title.strip() or not problem.statement.strip():
            raise FormatError(422, "problems_statement_required", "문제 제목과 지문을 입력해 주세요.")
        files = {file.path: file for file in manifest.files}
        build_resources = _editor_build_resources(archive, assets, files)
        resources = {checkers[0].original_filename: checkers[0]}
        for asset in assets:
            name = asset.original_filename
            if (asset.category != "package-files/package-resource" or name == "editor-project.json"
                    or re.fullmatch(r"blob-[0-9a-f]{64}\.bin", name)
                    or (build_resources is not None and name != "testlib.h"
                        and (name, files[asset.file].sha256) not in build_resources)):
                continue
            if name in resources and resources[name].file != asset.file:
                raise FormatError(422, "problems_resource_conflict", "채점 보조 파일의 이름이 중복됩니다.")
            resources.setdefault(name, asset)
        if len(resources) > 100 or any(len(name) > 150 for name in resources):
            raise FormatError(422, "problems_too_many_resources", "채점 보조 파일을 최대 100개까지 사용할 수 있습니다.")

        paths = {case.input for case in active.testcases} | {case.output for case in active.testcases}
        resource_paths = {asset.file for asset in resources.values()}
        # Editor exports and execution snapshots deduplicate content by SHA.
        # Repeated cases or ZIP paths must not consume the payload budget again.
        payloads = {files[path].sha256: files[path].size for path in paths | resource_paths}
        if (any(size > MAX_DATA_FILE for size in payloads.values())
                or sum(payloads.values()) > MAX_PACKAGE_WORKLOAD):
            raise FormatError(422, "problems_judge_package_large", "활성 채점 자료의 크기 한도를 초과했습니다.")
        for path in paths:
            # The current judge protocol sends UTF-8 input/output text.
            decoder = codecs.getincrementaldecoder("utf-8-sig")()
            try:
                with archive.open(path) as stream:
                    while chunk := stream.read(1024 * 1024):
                        decoder.decode(chunk)
                    decoder.decode(b"", final=True)
            except UnicodeError as exc:
                raise FormatError(422, "problems_test_encoding", "채점 입력과 정답 파일은 UTF-8이어야 합니다.") from exc

        documents = {
            "catalog_id": problem.catalog_id, "catalog_digest": problem.catalog_digest,
            "title": problem.title, "statement": problem.statement,
            "time_limit_ms": problem.time_limit_ms, "memory_limit_mb": problem.memory_limit_mb,
            "languages": problem.allowed_languages,
            "default_language": problem.default_statement_language,
            "translations": {code: value.model_dump() for code, value in problem.statement_translations.items()},
        }
        allowed_images = {"image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml", "image/avif"}
        image_ids = set(re.findall(r"asset://(asset-\d+)", problem.statement))
        for value in problem.statement_translations.values():
            image_ids.update(re.findall(r"asset://(asset-\d+)", value.statement))
        documents["assets"] = {
            asset.id: {"path": asset.file, "mime_type": asset.mime_type}
            for asset in assets
            if asset.category == "assets" and asset.mime_type in allowed_images
            and asset.id in image_ids and files[asset.file].size <= 10 * 1024**2
        }
        judge = {
            "catalog_id": problem.catalog_id, "catalog_digest": problem.catalog_digest,
            "testcases": [
                {
                    "index": case.display_order, "input": case.input, "output": case.output,
                    "input_sha": files[case.input].sha256, "answer_sha": files[case.output].sha256,
                    **{key: getattr(case, key) for key in ("time_limit_ms_override", "memory_limit_mb_override") if getattr(case, key) is not None},
                }
                for case in sorted(active.testcases, key=lambda case: case.display_order)
            ],
            "resources": [
                {"name": name, "role": asset.category.removeprefix("package-files/"),
                 "path": asset.file, "sha256": files[asset.file].sha256,
                 **({"source_language": asset.source_language, "runtime_profile_id": asset.runtime_profile_id}
                    if asset.category == "package-files/checker" else {})}
                for name, asset in sorted(resources.items())
            ],
            "language_resource_limits": {
                language: value.model_dump(exclude_none=True) for language, value in problem.language_resource_limits.items()
            },
            "subtasks": [item.model_dump() for item in active.subtasks],
        }
        return {"document": documents, "judge": judge}

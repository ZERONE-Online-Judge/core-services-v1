from zoj_judge_formats.catalog import CATALOG_ID, CATALOG_DIGEST, assignment_profile, runtime_profile_id
"""Exercise real package validation with small boundary fixtures, not large files."""
import hashlib
import io
import json
import zipfile

import pytest

from zoj_judge_formats import problem_package, snapshot, snapshot_limits
from zoj_judge_formats.errors import FormatError


def package(input_bytes=10, output_bytes=1, checker_bytes=1, *, repeated=1, inactive_bytes=0,
            time_limit_ms=1000, memory_limit_mb=128):
    files = {"in.txt": b"i" * input_bytes, "out.txt": b"o" * output_bytes,
             "checker.cpp": b"c" * checker_bytes}
    manifest = {
        "format": "zoj-problem", "version": 1,
        "problem": {"problem_code": "A", "title": "Workload boundary", "statement": "Read input.",
                    "display_order": 1, "time_limit_ms": time_limit_ms, "memory_limit_mb": memory_limit_mb,
                    "allowed_languages": ["cpp17"], "catalog_id": CATALOG_ID, "catalog_digest": CATALOG_DIGEST},
        "assets": [{"id": "asset-1", "file": "checker.cpp", "original_filename": "checker.cpp",
                    "mime_type": "text/plain", "category": "package-files/checker",
                    "created_at": "2026-01-01T00:00:00+00:00", "source_language": "cpp17", "runtime_profile_id": runtime_profile_id("cpp17")}],
        "testcase_sets": [{"version": 1, "is_active": True,
                           "testcases": [{"display_order": n + 1, "input": "in.txt", "output": "out.txt"}
                                         for n in range(repeated)]}],
    }
    if inactive_bytes:
        files["inactive.txt"] = b"z" * inactive_bytes
        manifest["testcase_sets"].append({"version": 2, "is_active": False,
                                         "testcases": [{"display_order": 1, "input": "inactive.txt", "output": "out.txt"}]})
    manifest["files"] = [{"path": name, "size": len(content), "sha256": hashlib.sha256(content).hexdigest()}
                         for name, content in files.items()]
    upload = io.BytesIO()
    with zipfile.ZipFile(upload, "w") as archive:
        archive.writestr("manifest.json", json.dumps(manifest))
        for name, content in files.items():
            archive.writestr(name, content)
    upload.seek(0)
    return upload


def test_shared_budget_leaves_room_for_snapshot_source_manifest_and_zip_headers():
    assert snapshot.MAX_CONTENT == snapshot_limits.MAX_CONTENT == 512 * 1024**2
    assert snapshot_limits.MAX_SNAPSHOT_WORKLOAD == 508 * 1024**2
    assert problem_package.MAX_UPLOAD == problem_package.MAX_UNPACKED == problem_package.MAX_PACKAGE_WORKLOAD == 2 * 1024**3
    assert problem_package.MAX_FILE == 128 * 1024**2
    assert snapshot.MAX_DATA_FILE == problem_package.MAX_DATA_FILE == 128 * 1024**2
    overhead = (snapshot.MAX_ENTRIES * (zipfile.sizeFileHeader + zipfile.sizeCentralDir + 2 * len("blobs/" + "a" * 64))
                + zipfile.sizeEndCentDir)
    assert overhead <= snapshot_limits.ZIP_OVERHEAD_BUDGET
    assert (snapshot_limits.MAX_SNAPSHOT_WORKLOAD + snapshot.MAX_SOURCE + snapshot.MAX_MANIFEST
            + snapshot_limits.ZIP_OVERHEAD_BUDGET) <= snapshot.MAX_CONTENT


def test_active_workload_accepts_the_boundary_and_rejects_one_more_byte(monkeypatch):
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 1024)
    assert len(problem_package.package_spec(package(1022))["judge"]["testcases"]) == 1
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(package(1023))
    assert failure.value.detail["code"] == "problems_judge_package_large"


def test_reused_testcase_blobs_count_once_in_the_active_workload(monkeypatch):
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 701)
    spec = problem_package.package_spec(package(600, output_bytes=100, repeated=2))
    assert len(spec["judge"]["testcases"]) == 2
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 700)
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(package(600, output_bytes=100, repeated=2))
    assert failure.value.detail["code"] == "problems_judge_package_large"


def test_different_paths_and_roles_with_same_sha_share_payload_budget(monkeypatch):
    source = package(600, output_bytes=100, repeated=2)
    with zipfile.ZipFile(source) as archive:
        manifest = json.loads(archive.read("manifest.json"))
        files = {name: archive.read(name) for name in archive.namelist() if name != "manifest.json"}
    # Two ZIP paths share the input content; the checker has the output's
    # content hash too. Validating a package never executes this fixture code.
    files["alias.in"] = files["in.txt"]
    files["checker.cpp"] = files["out.txt"]
    manifest["testcase_sets"][0]["testcases"][1]["input"] = "alias.in"
    manifest["files"] = [{"path": name, "size": len(content), "sha256": hashlib.sha256(content).hexdigest()}
                         for name, content in files.items()]
    upload = io.BytesIO()
    with zipfile.ZipFile(upload, "w") as archive:
        archive.writestr("manifest.json", json.dumps(manifest))
        for name, content in files.items():
            archive.writestr(name, content)
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 700)
    spec = problem_package.package_spec(upload)
    assert spec["judge"]["testcases"][0]["input_sha"] == spec["judge"]["testcases"][1]["input_sha"]
    assert spec["judge"]["resources"][0]["sha256"] == spec["judge"]["testcases"][0]["answer_sha"]
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 699)
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(upload)
    assert failure.value.detail["code"] == "problems_judge_package_large"


def test_checker_resources_are_included_in_workload(monkeypatch):
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 1024)
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(package(250, output_bytes=125, checker_bytes=650))
    assert failure.value.detail["code"] == "problems_judge_package_large"


def test_inactive_test_versions_do_not_consume_active_workload(monkeypatch):
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 10)
    spec = problem_package.package_spec(package(7, inactive_bytes=4096))
    assert len(spec["judge"]["testcases"]) == 1
    assert spec["judge"]["testcases"][0]["input"] == "in.txt"


def test_individual_file_limit_remains_independent(monkeypatch):
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 1024)
    monkeypatch.setattr(problem_package, "MAX_DATA_FILE", 32)
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(package(33))
    assert failure.value.detail["code"] == "problems_judge_package_large"


@pytest.mark.parametrize("time_ms,memory_mb", [(100, 16), (1234, 16), (250, 4), (15000, 4), (15000, 1024)])
def test_accepted_package_roundtrips_through_stored_snapshot_with_wire_boundary(monkeypatch, time_ms, memory_mb):
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 1024)
    upload = package(1022, time_limit_ms=time_ms, memory_limit_mb=memory_mb)
    parsed = problem_package.package_spec(upload)
    spec = parsed["judge"]
    assert parsed["document"]["time_limit_ms"] == time_ms
    assert parsed["document"]["memory_limit_mb"] == memory_mb
    code = b"int main() { return 0; }"
    code_sha = hashlib.sha256(code).hexdigest()
    operation = "a" * 32
    manifest = {
        **assignment_profile("cpp17"), "format": "zoj-editor-judge-v1", "operation_id": operation, "project_id": "b" * 32,
        "context_hash": "c" * 64, "time_limit_ms": time_ms, "memory_limit_mb": memory_mb,
        "source": {"name": "solution.cpp", "language": "cpp17", "sha256": code_sha},
        "testcases": [{key: value for key, value in case.items() if key not in {"input", "output"}}
                      for case in spec["testcases"]],
        "resources": [{key: value for key, value in item.items() if key != "path"}
                      for item in spec["resources"]],
    }
    paths = {case["input_sha"]: case["input"] for case in spec["testcases"]}
    paths.update({case["answer_sha"]: case["output"] for case in spec["testcases"]})
    paths.update({item["sha256"]: item["path"] for item in spec["resources"]})
    wire = io.BytesIO()
    with zipfile.ZipFile(upload) as source, zipfile.ZipFile(wire, "w") as archive:
        archive.writestr(zipfile.ZipInfo("manifest.json"), json.dumps(manifest, separators=(",", ":")))
        archive.writestr(zipfile.ZipInfo("blobs/" + code_sha), code)
        for sha, name in paths.items():
            archive.writestr(zipfile.ZipInfo("blobs/" + sha), source.read(name))
    monkeypatch.setattr(snapshot, "MAX_CONTENT", len(wire.getvalue()))
    assignment, _ = snapshot.assignment_from_snapshot(wire, operation, lambda content: hashlib.sha256(content).hexdigest())
    assert assignment["submission"]["source_code"] == code.decode()
    assert len(assignment["testcases"]) == 1
    # Conversion preserves declared limits; the native executor separately
    # applies its existing 16MiB minimum rather than rewriting the package.
    assert assignment["problem"]["time_limit_ms"] == time_ms
    assert assignment["problem"]["memory_limit_mb"] == memory_mb
    monkeypatch.setattr(snapshot, "MAX_CONTENT", len(wire.getvalue()) - 1)
    with pytest.raises(ValueError):
        snapshot.assignment_from_snapshot(wire, operation, lambda content: hashlib.sha256(content).hexdigest())


@pytest.mark.parametrize("field,value", [("time_limit_ms", 99), ("time_limit_ms", 15001),
                                        ("memory_limit_mb", 3), ("memory_limit_mb", 1025)])
def test_base_resource_limits_reject_values_outside_the_import_contract(field, value):
    limits = {"time_limit_ms": 1000, "memory_limit_mb": 128, field: value}
    with pytest.raises(FormatError):
        problem_package.package_spec(package(**limits))
    with pytest.raises(ValueError):
        snapshot.Snapshot.model_validate({
            "format": "zoj-editor-judge-v1", "operation_id": "a" * 32, "project_id": "b" * 32,
            "context_hash": "c" * 64, **limits,
            "source": {"name": "main.cpp", "language": "cpp17", "sha256": "d" * 64},
            "testcases": [{"index": 1, "input_sha": "e" * 64, "answer_sha": "f" * 64}],
            "resources": [{"name": "checker.cpp", "role": "checker", "sha256": "0" * 64}],
        })


@pytest.mark.parametrize("field,value", [("time_limit_ms", 15000), ("memory_limit_mb", 4)])
def test_base_expansion_does_not_expand_explicit_language_or_case_limits(field, value):
    with pytest.raises(ValueError):
        problem_package.ResourceLimit.model_validate({field: value})
    with pytest.raises(ValueError):
        problem_package.ArchiveCase.model_validate({
            "display_order": 1, "input": "in.txt", "output": "out.txt", field + "_override": value,
        })
    with pytest.raises(ValueError):
        snapshot.Case.model_validate({
            "index": 1, "input_sha": "e" * 64, "answer_sha": "f" * 64, field + "_override": value,
        })


def test_package_validation_endpoint_keeps_the_boundary_error_contract(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient
    from zoj_judge.main import create_app
    from zoj_judge.settings import Settings

    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 1024)
    settings = Settings(database_path=tmp_path / "judge.sqlite3", artifact_dir=tmp_path / "files",
                        client_secrets={"problems": "p" * 32}, admin_secret="a" * 32)
    headers = {"Authorization": "Bearer " + "p" * 32, "Content-Type": "application/zip"}
    with TestClient(create_app(settings)) as client:
        response = client.post("/api/judge/v1/problems/package/validate", headers=headers,
                               content=package(1022).getvalue())
        assert response.status_code == 200
        assert response.json()["data"]["document"]["title"] == "Workload boundary"
        response = client.post("/api/judge/v1/problems/package/validate", headers=headers,
                               content=package(1023).getvalue())
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "problems_judge_package_large"


def test_full_package_can_exceed_one_execution_snapshot(monkeypatch):
    # The service batches a large package; its validity does not depend on
    # whether all tests could fit in one execution snapshot.
    monkeypatch.setattr(problem_package, "MAX_PACKAGE_WORKLOAD", 8192)
    monkeypatch.setattr(snapshot, "MAX_CONTENT", 4096)
    assert problem_package.package_spec(package(5000))["judge"]["testcases"][0]["index"] == 1


def test_package_receiver_uses_archive_limit_not_generic_artifact_limit(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient
    from zoj_judge.main import create_app
    from zoj_judge.settings import Settings

    content = package().getvalue()
    assert len(content) > 1024
    monkeypatch.setattr(problem_package, "MAX_UPLOAD", len(content))
    settings = Settings(database_path=tmp_path / "judge.sqlite3", artifact_dir=tmp_path / "files",
                        max_artifact_bytes=1024, client_secrets={"problems": "p" * 32}, admin_secret="a" * 32)
    headers = {"Authorization": "Bearer " + "p" * 32, "Content-Type": "application/zip"}
    with TestClient(create_app(settings)) as client:
        response = client.post("/api/judge/v1/problems/package/validate", headers=headers, content=content)
        assert response.status_code == 200
        response = client.post("/api/judge/v1/problems/package/validate", headers=headers, content=content + b"x")
        assert response.status_code == 413
        assert response.json()["error"]["code"] == "request_too_large"
        # An ordinary snapshot continues to use the independently configured
        # artifact cap; increasing package reception does not broaden it.
        response = client.post("/api/judge/v1/problems/snapshots/" + "a" * 32, headers=headers, content=content)
        assert response.status_code == 413


def with_editor_resources(*, metadata=True, malformed=None):
    """Keep archival aux files present while declaring Editor build choices."""
    base = package()
    with zipfile.ZipFile(base) as archive:
        manifest = json.loads(archive.read("manifest.json"))
        files = {name: archive.read(name) for name in archive.namelist() if name != "manifest.json"}
    sources = {}

    def asset(name, content):
        files[name] = content
        manifest["assets"].append({"id": "asset-" + str(len(manifest["assets"]) + 1), "file": name,
                                   "original_filename": name, "mime_type": "text/plain",
                                   "category": "package-files/package-resource", "created_at": "2026-01-01T00:00:00+00:00", "source_language": "cpp17", "runtime_profile_id": runtime_profile_id("cpp17")})

    for name, kind, attach in [("resource.h", "resource", None), ("default-aux.h", "aux", None),
                                ("included-aux.h", "aux", True), ("generator.cpp", "source", None),
                                *[(f"archive-{index}.txt", "aux", False) for index in range(105)]]:
        content = name.encode()
        asset(name, content)
        sources[name] = {"name": name, "kind": kind, "sha256": hashlib.sha256(content).hexdigest(), "size": len(content),
                         **({"attach_to_build": attach} if attach is not None else {})}
    asset("testlib.h", b"vendor testlib")
    asset("TESTLIB-LICENSE", b"keep license")
    if metadata:
        value = {"format": "zoj-editor-source-v1", "document": {"files": sources}}
        if malformed:
            malformed(value)
        asset("editor-project.json", json.dumps(value).encode())
    manifest["files"] = [{"path": name, "size": len(content), "sha256": hashlib.sha256(content).hexdigest()}
                         for name, content in files.items()]
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w") as archive:
        archive.writestr("manifest.json", json.dumps(manifest))
        for name, content in files.items():
            archive.writestr(name, content)
    output.seek(0)
    return output


def test_editor_metadata_uses_build_resources_and_keeps_archival_files():
    upload = with_editor_resources()
    result = problem_package.package_spec(upload)
    assert {item["name"] for item in result["judge"]["resources"]} == {
        "checker.cpp", "testlib.h", "resource.h", "default-aux.h", "included-aux.h"}
    with zipfile.ZipFile(upload) as archive:
        assert archive.read("archive-104.txt") == b"archive-104.txt"
        assert archive.read("TESTLIB-LICENSE") == b"keep license"
        assert archive.read("generator.cpp") == b"generator.cpp"


def test_packages_without_editor_metadata_keep_legacy_resource_validation():
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(with_editor_resources(metadata=False))
    assert failure.value.detail["code"] == "problems_too_many_resources"


@pytest.mark.parametrize("mutation", [
    lambda value: value.update(format="unknown"),
    lambda value: value["document"].update(files=[]),
    lambda value: value["document"]["files"]["resource.h"].update(kind="unknown"),
    lambda value: value["document"]["files"]["resource.h"].update(attach_to_build=0),
    lambda value: value["document"]["files"]["resource.h"].update(sha256="a" * 64),
    lambda value: value["document"]["files"]["resource.h"].update(size=True),
    lambda value: value["document"]["files"].update({"missing.h": {"name": "missing.h", "kind": "resource",
        "sha256": hashlib.sha256(b"resource.h").hexdigest(), "size": len(b"resource.h")}}),
])
def test_invalid_editor_metadata_cannot_silently_omit_execution_files(mutation):
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(with_editor_resources(malformed=mutation))
    assert failure.value.detail["code"] == "problems_editor_metadata_invalid"


def test_archive_limits_reject_the_first_extra_byte_without_large_fixtures(monkeypatch):
    upload = package(64)
    raw = upload.getvalue()
    with zipfile.ZipFile(upload) as archive:
        expanded = sum(item.file_size for item in archive.infolist())
    monkeypatch.setattr(problem_package, "MAX_UPLOAD", len(raw))
    monkeypatch.setattr(problem_package, "MAX_UNPACKED", expanded)
    monkeypatch.setattr(problem_package, "MAX_FILE", 64)
    assert problem_package.package_spec(io.BytesIO(raw))["document"]["title"] == "Workload boundary"
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(io.BytesIO(raw + b"x"))
    assert failure.value.status_code == 413
    monkeypatch.setattr(problem_package, "MAX_UNPACKED", expanded - 1)
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(io.BytesIO(raw))
    assert failure.value.detail["code"] == "problem_archive_invalid"
    monkeypatch.setattr(problem_package, "MAX_UNPACKED", expanded)
    monkeypatch.setattr(problem_package, "MAX_FILE", 63)
    with pytest.raises(FormatError) as failure:
        problem_package.package_spec(io.BytesIO(raw))
    assert failure.value.detail["code"] == "problem_archive_invalid"

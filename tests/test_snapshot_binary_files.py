import hashlib
import io
import json
import zipfile

import pytest

from zoj_judge_formats.catalog import assignment_profile, runtime_profile_id
from zoj_judge_formats.snapshot import assignment_from_snapshot
from zoj_judge_formats.problem_package import package_spec
from tests.test_problem_package_workload import package


@pytest.mark.parametrize("source", [b"int main(){return 0;}", b"\xff"])
def test_snapshot_preserves_binary_test_data_but_requires_utf8_source(source):
    raw_input, raw_output = b"\x00\xff\r\n", b"\xff\x00\r\n42"
    checker = b"int main(){return 1;}"
    blobs = {hashlib.sha256(value).hexdigest(): value for value in (source, raw_input, raw_output, checker)}
    digest = lambda value: hashlib.sha256(value).hexdigest()
    identifier = "a" * 32
    manifest = {"format": "zoj-editor-judge-v1", **assignment_profile("cpp17"),
                "operation_id": identifier, "project_id": "b" * 32, "context_hash": "c" * 64,
                "source": {"name": "Main.cc", "language": "cpp17", "sha256": digest(source)},
                "time_limit_ms": 1000, "memory_limit_mb": 128,
                "testcases": [{"index": 1, "input_sha": digest(raw_input), "answer_sha": digest(raw_output)}],
                "resources": [{"name": "checker.cpp", "role": "checker", "sha256": digest(checker),
                               "source_language": "cpp17", "runtime_profile_id": runtime_profile_id("cpp17")} ]}
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, "w") as output:
        output.writestr("manifest.json", json.dumps(manifest))
        for sha, value in blobs.items():
            output.writestr("blobs/" + sha, value)
    stored = {}
    def put(value):
        sha = digest(value)
        stored[sha] = value
        return sha
    if source == b"\xff":
        with pytest.raises(ValueError):
            assignment_from_snapshot(archive, identifier, put)
    else:
        assignment, _ = assignment_from_snapshot(archive, identifier, put)
        assert assignment["submission"]["source_code"] == source.decode()
        assert stored[digest(raw_input)] == raw_input and stored[digest(raw_output)] == raw_output
        assert assignment["testcases"][0]["input_url"] == "artifact://" + digest(raw_input)


def test_problem_package_keeps_binary_input_and_expected_hashes():
    with zipfile.ZipFile(package()) as source:
        manifest = json.loads(source.read('manifest.json'))
        files = {name: source.read(name) for name in source.namelist() if name != 'manifest.json'}
    files['in.txt'], files['out.txt'] = b'\x00\xff\r\n', b'\xff\x00\r\n42'
    manifest['files'] = [{'path': name, 'size': len(body), 'sha256': hashlib.sha256(body).hexdigest()}
                         for name, body in files.items()]
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, 'w') as target:
        target.writestr('manifest.json', json.dumps(manifest))
        for name, body in files.items():
            target.writestr(name, body)
    spec = package_spec(archive)
    case = spec['judge']['testcases'][0]
    assert case['input_sha'] == hashlib.sha256(files['in.txt']).hexdigest()
    assert case['answer_sha'] == hashlib.sha256(files['out.txt']).hexdigest()

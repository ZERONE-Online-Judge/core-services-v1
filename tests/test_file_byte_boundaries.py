"""Expand actual 128 MiB ZIP members using bounded buffers, never giant bytes."""
import hashlib
import io
import json
import zipfile

import pytest

from zoj_judge_formats import problem_package
from zoj_judge_formats.errors import FormatError
from tests.test_problem_package_workload import package


@pytest.mark.parametrize("member", ["in.txt", "out.txt"])
@pytest.mark.parametrize("delta", [-1, 0, 1])
def test_real_individual_data_member_boundary_uses_streamed_bytes(monkeypatch, member, delta):
    size = 128 * 1024**2 + delta
    with zipfile.ZipFile(package()) as original:
        manifest = json.loads(original.read("manifest.json"))
        others = {name: original.read(name) for name in original.namelist()
                  if name not in {"manifest.json", member}}
    digest = hashlib.sha256()
    chunk = b"x" * 1024**2
    remaining = size
    while remaining:
        part = chunk[:min(len(chunk), remaining)]
        digest.update(part)
        remaining -= len(part)
    for item in manifest["files"]:
        if item["path"] == member:
            item.update(size=size, sha256=digest.hexdigest())
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=1) as archive:
        archive.writestr("manifest.json", json.dumps(manifest))
        for name, content in others.items():
            archive.writestr(name, content)
        with archive.open(member, "w", force_zip64=True) as stream:
            remaining = size
            while remaining:
                part = chunk[:min(len(chunk), remaining)]
                stream.write(part)
                remaining -= len(part)
    read_bytes = 0
    original_read = zipfile.ZipExtFile.read
    def bounded_read(self, count=-1):
        nonlocal read_bytes
        if self.name == member:
            assert 0 < count <= problem_package.CHUNK
        content = original_read(self, count)
        if self.name == member:
            read_bytes += len(content)
        return content
    monkeypatch.setattr(zipfile.ZipExtFile, "read", bounded_read)
    if delta > 0:
        with pytest.raises(FormatError):
            with problem_package.read_archive(output):
                pytest.fail("Oversized member yielded")
        assert read_bytes == 0
    else:
        with problem_package.read_archive(output) as (_, accepted):
            assert next(item for item in accepted.files if item.path == member).size == size
        assert read_bytes == size

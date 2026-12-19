"""One compiler invocation in a disposable container. No mounts or credentials."""
from pathlib import Path
import json
import shutil
import subprocess
import sys
import tempfile
from contextlib import contextmanager

from app.prepared_checker import build
from app.prepared_protocol import MAX_CHECKER_BYTES, MAX_MEMBER, identity
from app.judge_catalog import CATALOG_DIGEST


class Compiler:
    work_root = Path("/tmp/work")

    def __init__(self, lengths):
        self.lengths = iter(lengths)

    @staticmethod
    def _check_cancelled():
        pass  # The broker kills the entire container on timeout or disconnect.

    @contextmanager
    def _open_object_url(self, url, **kwargs):
        remaining = next(self.lengths)
        class Input:
            def read(self, size):
                nonlocal remaining
                data = sys.stdin.buffer.read(min(remaining, size))
                if remaining and not data:
                    raise EOFError("incomplete input")
                remaining -= len(data)
                return data
        yield Input()
        if remaining:
            raise ValueError("unconsumed input")

    @staticmethod
    def _run_compiler(command, folder, *, environment, timeout_seconds, artifact_plan):
        with tempfile.TemporaryFile() as log:
            result = subprocess.run(command, cwd=folder, env=environment, stdin=subprocess.DEVNULL,
                                    stdout=log, stderr=log, timeout=timeout_seconds)
            log.seek(max(0, log.tell() - 2048))
            result.stderr = log.read()
            return result

    @staticmethod
    def _compiler_message(result):
        return result.stderr.decode("utf-8", "replace")


def main():
    header = json.loads(sys.stdin.buffer.readline(4 * 1024**2))
    spec, sizes = header["spec"], header["sizes"]
    if (spec["catalog_digest"] != CATALOG_DIGEST or len(spec["inputs"]) != len(sizes)
            or any(type(n) is not int or not 0 <= n <= MAX_MEMBER for n in sizes)
            or sum(sizes) > MAX_CHECKER_BYTES):
        raise ValueError("invalid checker input")
    files = [{**item, "url": "artifact://" + item["sha256"], "source_language": spec["language"],
              "runtime_profile_id": spec["runtime_profile_id"]} for item in spec["inputs"]]
    job = {"judge_job_id": "build", "package_files": files, "checker_build_key": identity(spec)}
    with build(Compiler(sizes), job) as archive, archive.open("rb") as stream:
        shutil.copyfileobj(stream, sys.stdout.buffer, 1024**2)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(type(error).__name__, str(error)[-2048:], file=sys.stderr)
        sys.exit(1)

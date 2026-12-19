"""Project known Problems checker packages onto their actual dependencies."""

import re

from zoj_judge_formats.catalog import runtime_profile_id
from zoj_judge_formats.prepared import HASH

# Both audited C++17 programs read the files passed in argv only. std-wcmp
# includes testlib.h. Keep the header for both and require its exact version.
# Any updated source/header must be reviewed before opting back in.
SOURCES = {
    "std-wcmp.cpp": "81b8c97b755ff7e6331c212a054ab7d1a2378cc65786a0439f78e379c60e9fec",
    "lines.cpp": "4fd1012331a13b7cd4d67ae913c81edff3fc85d5ea876d7e862d1168cd5133af",
}
TESTLIB = "bb323e3c89285214966076e0d23d5a295c5f6126da7ff198c1276ddb95ecb1a0"
FILE_FIELDS = {"role", "url", "asset_id", "storage_key", "original_filename", "name", "path", "sha256"}


def execution_assignment(service, assignment):
    """Preserve the original for authorization, fingerprinting and archival.

    Only the execution copy omits unused import metadata and samples. Core
    and the agent still derive their normal build key from exactly the same
    files, ABI, compiler and runtime. Never modify the test list or answers.
    """
    if service != "problems" or any(assignment.get(field) for field in (
        "task_type", "reference_output", "reference_output_batch", "bundle_url",
        "compiled_checker", "disk_bundle",
    )):
        return assignment
    files = assignment.get("package_files") or []
    if len(files) <= 2:
        return assignment
    seen = set()
    checker = header = None
    for item in files:
        name = item.get("original_filename")
        url = item.get("url")
        if (not isinstance(name, str) or item.get("name", name) != name or name in seen
                or not isinstance(url, str) or not url.startswith("artifact://")):
            return assignment
        seen.add(name)
        checksum = url.removeprefix("artifact://")
        if not HASH.fullmatch(checksum) or any(
            item.get(field, checksum) != checksum for field in ("sha256", "storage_key", "asset_id")
        ):
            return assignment
        if item.get("role") == "checker":
            if (checker is not None or SOURCES.get(name) != checksum
                    or item.get("source_language") != "cpp17"
                    or item.get("runtime_profile_id") != runtime_profile_id("cpp17")
                    or item.keys() - FILE_FIELDS - {"source_language", "runtime_profile_id"}):
                return assignment
            checker = item
        elif item.get("role") == "package-resource" and not item.keys() - FILE_FIELDS:
            if name == "testlib.h" and checksum == TESTLIB:
                header = item
            elif name != "intake-source.json" and not re.fullmatch(r"sample-[0-9]{3,}\.(in|out)", name):
                return assignment
        else:
            return assignment
    if checker is None or header is None:
        return assignment
    return {**assignment, "package_files": [header, checker]}

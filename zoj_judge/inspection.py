"""Private, job-scoped judge evidence. Never part of history, leases or producer results."""

import base64
import hashlib
import json
import re
import zlib

from . import history

VERDICTS_FAILED = history.VERDICTS - {"accepted"}

SCHEMA = """
CREATE TABLE IF NOT EXISTS judge_inspection (
    core_id TEXT PRIMARY KEY REFERENCES jobs(core_id) ON DELETE CASCADE,
    payload BLOB NOT NULL
);
"""


def enabled(service, job):
    if job.get("task_type") not in (None, "judge") or job.get("reference_output"):
        return False
    return service == "problems" or (
        service == "contest"
        and (job.get("submission") or {}).get("submission_kind")
        in {"participant", "mock_judging", "operator_test"}
    )


def failures(result):
    if not result or result.get("final_status") in {"accepted", "compile_error"}:
        return []
    orders = {
        case["index"]
        for case in result.get("testcase_results") or ()
        if isinstance(case, dict)
        and type(case.get("index")) is int
        and case.get("final_status") in VERDICTS_FAILED
    }
    stopped = result.get("failed_testcase_order")
    if type(stopped) is int and stopped > 0:
        return [stopped, *sorted(orders - {stopped})]
    return sorted(orders)


def save(db, row, captures, failed_orders):
    if row["service"] not in {"contest", "problems"}:
        return
    job = json.loads(row["assignment"])
    if not enabled(row["service"], job):
        return
    # Provenance always comes from the submitted assignment, never the agent.
    sub = job.get("submission") or {}
    collect_all = job.get("collect_all_results") is True
    failed_orders = set(failed_orders if collect_all else failed_orders[:1])
    manifest = {}
    for c in job.get("testcases") or []:
        if (
            isinstance(c, dict)
            and type(c.get("display_order")) is int
            and c["display_order"] in failed_orders
        ):
            manifest[c["display_order"]] = {
                k: c[k]
                for k in (
                    "testcase_id",
                    "input_sha256",
                    "output_sha256",
                    "time_limit_ms_override",
                    "memory_limit_mb_override",
                )
                if isinstance(c.get(k), (int, str))
            }
    data = {
        "submission_id": sub.get("submission_id"),
        "source_sha": hashlib.sha256(sub.get("source_code", "").encode()).hexdigest(),
        "kind": sub.get("submission_kind"),
        "manifest": manifest,
        "collect_all_results": collect_all,
        "interactive": any(
            isinstance(x, dict) and x.get("role") == "interactor" for x in job.get("package_files") or []
        ),
    }
    if captures:
        data["cases"] = [c for c in captures if c["index"] in manifest and c["verdict"] in VERDICTS_FAILED]
    payload = json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode()
    if len(payload) > 12 * 1024**2:
        data.pop("cases", None)
        payload = json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode()
    if len(payload) <= 12 * 1024**2:
        db.execute("INSERT INTO judge_inspection VALUES (?,?)", (row["core_id"], zlib.compress(payload, 1)))


def preview(stream):
    if not stream:
        return None
    try:
        raw = base64.b64decode(stream["data"], validate=True)
    except (KeyError, ValueError):
        return None
    return {
        "text": raw.decode("utf-8", "replace"),
        "bytes": stream["size"],
        "truncated": len(raw) < stream["size"],
    }


def inspect_job(store, uid, requested):
    from .store import JudgeError

    with store.connect() as db:
        row = db.execute(
            """SELECT j.id,j.service,j.status,j.finished_at,a.source_job_id,i.payload
            FROM jobs j LEFT JOIN judge_job_actors a USING(core_id)
            LEFT JOIN judge_inspection i USING(core_id)
            WHERE j.core_id=? AND j.kind='judge' AND j.service IN ('contest','problems')""",
            (uid,),
        ).fetchone()
    if not row and store.settings.archive_socket:
        from .archive import inspection_data
        row, data, result = inspection_data(store, uid)
    else:
        if not row or row["finished_at"] is None:
            raise JudgeError(404, "submission_log_unavailable")
        data = json.loads(zlib.decompress(row["payload"])) if row["payload"] else {}
        result = history.result_document(store, uid) or {}
    legacy = {
        c["index"]: c
        for c in result.get("testcase_results") or ()
        if isinstance(c, dict) and type(c.get("index")) is int and c.get("final_status") in VERDICTS_FAILED
    }
    captures = {c["index"]: c for c in data.get("cases", []) if c.get("verdict") in VERDICTS_FAILED}
    manifest = {int(i): v for i, v in data.get("manifest", {}).items()}
    indices = failures(result)
    orders = sorted(set(indices) | captures.keys())
    if data.get("collect_all_results") is False:
        # A parallel worker may have completed a later case before the stopping verdict.
        orders = indices[:1] or orders[:1]
    failed = result.get("failed_testcase_order")
    if failed not in orders:
        failed = next(iter(orders), None)
    if requested is not None and requested not in orders:
        raise JudgeError(404, "testcase_not_found")
    selected = requested if requested is not None else failed
    summaries = []
    for i in orders:
        trace = {**legacy.get(i, {}), **captures.get(i, {})}
        status = (
            trace.get("verdict")
            or trace.get("final_status")
            or (result.get("final_status") if failed == i else None)
        )
        summaries.append(
            {
                "index": i,
                "verdict": history.known(status, history.VERDICTS),
                **history.numeric(trace, history.METRICS),
                **history.numeric(
                    manifest.get(i, {}), ("time_limit_ms_override", "memory_limit_mb_override")
                ),
            }
        )
    case = captures.get(selected, {})
    old = legacy.get(selected, {})
    actual = preview(case.get("out"))
    if (
        actual is None
        and isinstance(old.get("output_base64"), str)
        and type(old.get("output_total_bytes")) is int
    ):
        actual = preview({"data": old["output_base64"][:87380], "size": old["output_total_bytes"]})
    message = (
        case.get("detail")
        or old.get("judge_message")
        or (result.get("judge_message") if selected == failed or not failed else None)
    )
    message = message if isinstance(message, str) else ""
    if message == result.get("compile_message"):
        message = ""
    # Legacy WA diagnostics contain a shortened example, not guaranteed complete output.
    excerpts = {}
    if not case and selected == failed and "[input]\n" in message and "\n[actual]\n" in message:
        parts = re.split(r"\n\[(?:input|expected|actual)\]\n", message, maxsplit=3)
        if len(parts) == 4:
            excerpts = {
                key: {"text": value[:2048], "truncated": True, "bytes": None}
                for key, value in zip(("input", "expected", "actual"), parts[1:])
            }
    detail = re.split(r"\n\[(?:input_storage_key|source_sha256|input)\]", message, maxsplit=1)[0]
    # Hash-based filenames are private implementation details, not checker diagnostics.
    detail = re.sub(r"^(testcase #\d+) \([0-9a-f]{64} / [0-9a-f]{64}\):", r"\1:", detail)
    return {
        "service": row["service"],
        "operation": row["id"],
        "reference": row["source_job_id"],
        "submission_id": data.get("submission_id"),
        "source_sha": data.get("source_sha"),
        "case_ref": manifest.get(selected, {}),
        "selected": selected,
        "cases": summaries,
        "failed": failed,
        "interactive": data.get("interactive", False),
        "actual": actual,
        "stdin": preview(case.get("in")),
        "excerpts": excerpts,
        "timeout_origin": case.get("timeout_origin") or old.get("timeout_origin"),
        "detail": detail.strip()[:4096],
        "compile_message": (result.get("compile_message") or "")[:16384],
    }

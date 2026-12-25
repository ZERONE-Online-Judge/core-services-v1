"""Read-only operations log. Never put source, diagnostics, paths or case data on the wire."""

import json
import math
import re
from collections import Counter
from functools import lru_cache

from zoj_judge_formats.catalog import effective_limits
from . import progress_history
from .actor_references import attach_admin_references
from .diagnostics import classify, issues

SCHEMA = """
CREATE INDEX IF NOT EXISTS judge_job_kind ON jobs(kind);
CREATE INDEX IF NOT EXISTS judge_job_service_kind ON jobs(service,kind);
CREATE TABLE IF NOT EXISTS judge_job_info (
    core_id TEXT PRIMARY KEY REFERENCES jobs(core_id) ON DELETE CASCADE,
    details TEXT NOT NULL
);
"""
VERDICTS = frozenset(
    (
        "accepted",
        "wrong_answer",
        "compile_error",
        "runtime_error",
        "time_limit_exceeded",
        "memory_limit_exceeded",
        "output_limit_exceeded",
        "system_error",
    )
)
TOOLS = {
    "validator": "입력 검증",
    "checker": "출력 검사",
    "generator": "입력 생성",
    "compile": "도구 컴파일",
    "package-build": "패키지 생성",
    "render": "지문 PDF 생성",
}
TOOL_STATES = {
    "ok",
    "error",
    "timeout",
    "time_limit",
    "memory_limit",
    "output_limit",
    "runtime_error",
    "failed",
    "compile_error",
    "signal",
}
PHASES = {
    "active": ("preparing", "judging", "running"),
    "waiting": ("waiting",),
    "completed": ("completed",),
    "failed": ("failed",),
    "cancelled": ("cancelled",),
}
METRICS = (
    "runtime_ms",
    "memory_kb",
    "cpu_limit_ms",
    "cpu_runtime_ms",
    "wall_limit_ms",
    "wall_runtime_ms",
    "attempts",
    "output_total_bytes",
    "score",
    "max_score",
)
PAGE_SIZE = 100
KINDS = {
    "judge": ("judge",),
    "tools": ("editor-execute-v1", "editor-tool-batch-v1"),
    "checker": ("judge-checker-build-v1",),
    "bundle": ("judge-disk-bundle-v1",),
}


def numeric(obj, keys):
    return {
        k: obj[k]
        for k in keys
        if type(obj.get(k)) in (int, float)
        and abs(obj[k]) < 2**53
        and math.isfinite(obj[k])
    }


def known(value, choices):
    return value if isinstance(value, str) and value in choices else None


def contest_metadata(problem):
    labels = {}
    for field, name, limit in (("title", "problem_title", 255), ("contest_title", "contest_title", 255),
                               ("problem_code", "problem_code", 32)):
        value = problem.get(field)
        if isinstance(value, str) and value.strip():
            labels[name] = " ".join(value.split())[:limit]
    return labels


def remember(db, uid, assignment, solution_name, *, service=None, problem_label=None):
    # Assignment and progress evidence are deliberately discarded on completion.
    info = {}
    problem = assignment.get("problem")
    if isinstance(problem, dict):
        if service == "contest":
            info.update(contest_metadata(problem))
        limits = numeric(problem, ("time_limit_ms", "memory_limit_mb"))
        identifier = problem.get("problem_id")
        if isinstance(identifier, (int, str)) and re.fullmatch(
            r"[A-Za-z0-9_.:-]{1,80}", str(identifier)
        ):
            info["problem_id"] = str(identifier)
        if service == "problems":
            if not problem_label and "problem_id" in info:
                problem_label = db.execute("""SELECT l.reference,l.title FROM prepared_labels l
                    JOIN prepared_bundles b ON b.service=l.service AND b.key=l.key
                    WHERE l.service='problems' AND l.project=? AND l.title!=''
                    ORDER BY b.updated_at DESC LIMIT 1""", (info["problem_id"],)).fetchone()
            if problem_label:
                info["problem_code"] = str(problem_label[0])
                info["problem_title"] = " ".join(problem_label[1].split())[:255]
        if len(limits) == 2:
            try:
                language = assignment["submission"]["language"]
                override = (problem.get("language_resource_limits") or {}).get(language)
                info.update(
                    numeric(
                        effective_limits(
                            limits["time_limit_ms"],
                            limits["memory_limit_mb"],
                            language,
                            override,
                        ),
                        limits,
                    )
                )
            except (ValueError, TypeError, KeyError, AttributeError):
                pass
    if solution_name:
        info["solution_name"] = re.split(r"[/\\]", solution_name)[-1][:150]
    if assignment.get("reference_output") is True:
        info["reference_output"] = True
    if assignment.get("scoring_mode") == "ioi":
        info["scoring_mode"] = "ioi"
    if isinstance(assignment.get("testcases"), list):
        info["test_count"] = len(assignment["testcases"])
    if isinstance(assignment.get("package_files"), list) and any(
        isinstance(i, dict) and i.get("role") == "interactor"
        for i in assignment["package_files"]
    ):
        info["interactive"] = True
    if type(assignment.get("command_count")) is int:
        info["command_count"] = assignment["command_count"]
    if info:
        db.execute("INSERT INTO judge_job_info VALUES(?,?)", (uid, json.dumps(info)))


def project(value, detail):
    if not isinstance(value, dict):
        return {}
    summary = numeric(
        value,
        (
            "runtime_ms",
            "memory_kb",
            "failed_testcase_order",
            "wall_ms",
            "cpu_ms",
            "exit_code",
            "size",
        ),
    )
    verdict = known(value.get("final_status"), VERDICTS)
    if verdict:
        summary["verdict"] = verdict
    if verdict == "system_error":
        summary["issue"] = {"source": "result", **classify(value.get("judge_message"))}
    if isinstance(value.get("ready"), bool):
        summary["ready"] = value["ready"]
    if known(value.get("status"), TOOL_STATES):
        summary["tool_status"] = value["status"]
    if isinstance(value.get("items"), list):
        tools = []
        for tool in value["items"][:4]:
            if not isinstance(tool, dict) or not isinstance(tool.get("result"), dict):
                continue
            result = tool["result"]
            tools.append(
                {
                    "name": TOOLS.get(known(tool.get("tool_kind"), TOOLS), "도구 실행"),
                    "status": known(result.get("status"), TOOL_STATES),
                    **numeric(result, ("exit_code", "cpu_ms", "wall_ms", "memory_kb")),
                }
            )
        if tools:
            summary["tools"] = tools
    cases = value.get("testcase_results")
    if isinstance(cases, list) and cases:
        counts = Counter()
        rows = []
        for case in cases[:10000]:
            if not isinstance(case, dict) or type(case.get("index")) is not int:
                continue
            status = known(case.get("final_status"), VERDICTS)
            if status:
                counts[status] += 1
                if detail:
                    rows.append(
                        {
                            "index": case["index"],
                            "verdict": status,
                            **numeric(case, METRICS),
                            **({"issue": {"source": "result", **classify(case.get("judge_message"))}}
                               if status == "system_error" else {}),
                        }
                    )
        if counts:
            summary["verdict_counts"] = dict(counts)
            if detail:
                summary["cases"] = sorted(rows, key=lambda c: c["index"])
    return summary


def read_result(store, uid, detail):
    return project(result_document(store, uid), detail)


def result_document(store, uid):
    with store.connect() as db:
        row = db.execute(
            "SELECT result,result_file,result_size FROM jobs WHERE core_id=?", (uid,)
        ).fetchone()
    if row is None:
        return {}
    try:
        if row["result"]:
            return json.loads(row["result"])
        name = row["result_file"]
        if (
            name
            and re.fullmatch(r"[0-9a-f]{32}-[0-9a-f]{64}\.json", name)
            and row["result_size"] <= 32 * 1024 * 1024
        ):
            with (store.settings.artifact_dir / "results" / name).open("rb") as source:
                data = json.load(source)
            return data.get("result") if isinstance(data, dict) else {}
    except (OSError, ValueError, RecursionError):
        pass
    return {}


@lru_cache(maxsize=2048)
def completed(store, uid):
    # Immutable terminal records only. Cache the small projection, never outputs.
    return read_result(store, uid, False)


def describe(job):
    kind = job["kind"]
    if kind == "judge":
        if job.get("reference_output"):
            return "정답 생성"
        if job.get("interactive"):
            return "인터랙티브 채점"
        if job.get("scoring_mode") == "ioi":
            return "부분 점수 채점"
        if job["service"] == "editor":
            return "풀이 검증" if job.get("test_count") else "풀이 실행"
        return "제출 채점"
    if kind == "editor-tool-batch-v1":
        return (
            " · ".join(dict.fromkeys(t["name"] for t in job.get("tools", [])))
            or "도구 일괄 실행"
        )
    if kind == "editor-execute-v1":
        return (
            "지문 PDF 생성"
            if (job.get("runtime_profile_id") or "").endswith(":editor-renderer-v2")
            else "도구 실행"
        )
    return {
        "judge-checker-build-v1": "검사기 사전 컴파일",
        "judge-disk-bundle-v1": "번들 사전 다운로드",
    }.get(kind, kind)


def select_page(db, service, view, node_id, q, cursor, job_id, kind):
    if job_id:
        return [
            r[0]
            for r in db.execute("SELECT seq FROM judge_log_catalog WHERE core_id=?", (job_id,))
        ], None
    params = []
    terms = ["1"]
    for column, value in (("service", service), ("node_id", node_id)):
        if value:
            terms.append(column + "=?")
            params.append(value)
    if q:
        terms.append(
            "(core_id GLOB ? OR (service IN ('editor','contest','problems') AND id GLOB ?))"
        )
        params.extend([q + "*", q + "*"])
    if kind == "work":
        terms.append("kind != ?")
        params.extend(KINDS["checker"])
    elif kind != "all":
        terms.append("kind IN (" + ",".join("?" for _ in KINDS[kind]) + ")")
        params.extend(KINDS[kind])
    if view != "all":
        terms.append("status IN (" + ",".join("?" for _ in PHASES[view]) + ")")
        params.extend(PHASES[view])

    def fetch(extra, n):
        # Running and waiting jobs are never archived. Keep pinning independent
        # of the size of the historical index.
        hot_only = bool(extra) or view in ("active", "waiting")
        source = "(SELECT rowid AS seq,* FROM jobs)" if hot_only else "judge_log_catalog"
        return [
            r[0]
            for r in db.execute(
                "SELECT seq FROM " + source + " WHERE "
                + " AND ".join(terms)
                + extra
                + " ORDER BY seq DESC LIMIT ?",
                (*params, n),
            )
        ]

    # Pin running work even behind a long waiting queue. Carry its row IDs
    # through pagination so a completion cannot duplicate an older pinned row.
    pinned = []
    ids = []
    if cursor:
        before, *pinned = map(int, cursor.split(","))
        terms.append("seq < ?")
        params.append(before)
    elif view == "all":
        pinned = fetch(
            " AND status IN ('preparing','judging','running')", PAGE_SIZE - 1
        )
        ids.extend(pinned)
    if pinned:
        terms.append("seq NOT IN (" + ",".join("?" for _ in pinned) + ")")
        params.extend(pinned)
    ids.extend(fetch("", PAGE_SIZE + 1 - len(ids)))
    more = len(ids) > PAGE_SIZE
    ids = ids[:PAGE_SIZE]
    return ids, ",".join(map(str, [ids[-1], *pinned])) if more else None


def history(
    store,
    *,
    service=None,
    view="all",
    node_id=None,
    q="",
    cursor=None,
    job_id=None,
    kind="all",
):
    from .store import ADMIN_BASE_COLUMNS, ADMIN_TABLES, admin_job

    with store.connect() as db:
        db.execute("BEGIN")
        ids, after = select_page(db, service, view, node_id, q, cursor, job_id, kind)
        if not ids:
            return {"items": [], "next_cursor": None}
        # Keep the jobs scan narrow, especially for multi-megabyte assignments.
        rows = db.execute(
            f"""SELECT jobs.rowid AS seq,{ADMIN_BASE_COLUMNS},
            CASE WHEN status IN ('preparing','judging','running') THEN evidence END AS live
            FROM {ADMIN_TABLES} WHERE jobs.rowid IN ({",".join("?" for _ in ids)})""",
            ids,
        )
        by_seq = {r["seq"]: r for r in rows}
        incidents = issues(db, [r["core_id"] for r in by_seq.values()
                                if r["status"] == "failed" or r["kind"] == "judge-checker-build-v1"])
        archived = {}
        if len(by_seq) != len(ids):
            archived = dict(db.execute(
                f"SELECT seq,core_id FROM judge_archive_index WHERE seq IN ({','.join('?' for _ in ids)})", ids
            ))
        items = []
        for seq in ids:
            if seq in archived:
                continue
            row = by_seq[seq]
            item = admin_job(row)
            if job_id and row["kind"] == "judge":
                item["progress_points"] = progress_history.read(db, row["core_id"])
                metrics = db.execute("SELECT metrics FROM judge_performance WHERE core_id=?",
                                     (row["core_id"],)).fetchone()
                if metrics:
                    item["performance"] = json.loads(metrics[0])
            item.pop("execution_revision", None)
            if row["live"]:
                item.update(
                    project({"testcase_results": json.loads(row["live"])}, bool(job_id))
                )
            items.append(item)
        attach_admin_references(db, {"page": {"recent_jobs": items, "active_jobs": []}})
    for item in items:
        if item["result_available"] and item["finished_at"]:
            uid = item["agent_job_id"]
            item.update(
                read_result(store, uid, True) if job_id else completed(store, uid)
            )
        item.update(incidents.get(item["agent_job_id"], {}))
        item["kind_label"] = describe(item)
        if not item.get("progress_total"):
            item["progress_total"] = (
                item.get("test_count")
                or item.get("command_count")
                or len(item.get("tools", []))
                or None
            )
        if item.get("progress_current") is None:
            item["progress_current"] = (
                sum(item.get("verdict_counts", {}).values())
                or len(item.get("tools", []))
                or None
            )
    if archived:
        from .archive import page
        by_sequence = page(store, archived, bool(job_id))
        by_sequence.update(zip((seq for seq in ids if seq not in archived), items, strict=True))
        items = [by_sequence[seq] for seq in ids]
    return {"items": items, "next_cursor": after}

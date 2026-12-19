"""Bounded, allowlisted diagnostics for the two admin log views."""

import json
import re
import time

SCHEMA = """
CREATE TABLE IF NOT EXISTS judge_job_incidents (
    core_id TEXT NOT NULL REFERENCES jobs(core_id) ON DELETE CASCADE,
    source TEXT NOT NULL, attempt INTEGER NOT NULL, code TEXT NOT NULL,
    http_status INTEGER, occurred_at REAL NOT NULL, occurrences INTEGER NOT NULL,
    PRIMARY KEY(core_id,source)
);
"""

# Never copy a compiler message, exception, command, path or testcase into the
# admin API. Even an authenticated agent can report participant-controlled text.
AGENT_CODES = {
    "judge_lease_exhausted": "judge_lease_exhausted",
    "채점 서버가 일시적으로 요청을 처리하지 못했습니다.": "backend_temporary",
    "채점 서버가 요청을 거절했습니다. 관리자에게 문의해 주세요.": "backend_rejected",
    "채점 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.": "backend_unavailable",
    "채점 작업에 접근할 수 없거나 작업이 더 이상 존재하지 않습니다.": "job_unavailable",
    "채점 결과 증거 검증에 실패했습니다. 관리자에게 문의해 주세요.": "testcase_results_invalid",
    "채점할 활성 테스트가 없습니다. 테스트 케이스를 등록하고 활성화한 뒤 다시 요청해 주세요.": "testcases_not_ready",
    "실행 시간 측정 정보를 재확인하지 못했습니다. 채점 환경을 확인해 주세요.": "timing_unconfirmed",
    "checker build identity differs": "checker_build_identity_invalid",
    "unsupported checker build platform": "checker_platform",
    "checker build input exceeds file limit": "checker_input_size",
    "checker inputs exceed capacity": "checker_input_size",
    "checker build input checksum differs": "checker_checksum",
    "checker source exceeds source limit": "checker_input_size",
    "unsafe compiler artifact": "checker_artifact_invalid",
    "compiled checker package exceeds capacity": "checker_package_too_large",
    "compiled checker archive exceeds capacity": "checker_package_too_large",
    "reference_batch_capacity_unavailable": "reference_batch_capacity_unavailable",
    "runtime_profile_mismatch": "runtime_profile_mismatch",
    "checker_runtime_profile_mismatch": "runtime_profile_mismatch",
    "unsupported_runtime_profile": "runtime_profile_mismatch",
    "invalid interactive assignment or unsupported agent": "interactive_assignment_invalid",
    "isolate:binary unavailable": "isolate_unavailable",
}
UPLOAD_CODES = {
    "artifact_quota_exceeded", "request_too_large", "invalid_editor_result",
    "invalid_checker_package", "invalid_checker_result", "checker_manifest_invalid",
    "checker_build_identity_invalid", "checker_package_too_large", "checker_build_missing",
}
BUNDLE_CODES = {
    "JudgeError: artifact_quota_exceeded": "artifact_quota_exceeded",
    "OperationalError: database is locked": "database_locked",
    "ValueError: reusable disk cache is busy": "bundle_cache_busy",
    "ValueError: bundle exceeds disk capacity": "bundle_too_large",
    "ValueError: bundle exceeds reusable disk cache capacity": "bundle_too_large",
}


def classify(message):
    text = message[:4096] if isinstance(message, str) else ""
    if text == "Core checker unavailable":
        return {"code": "core_checker_unavailable"}
    if text == "checker compile failed" or text.startswith("checker compile failed:"):
        return {"code": "checker_compile_failed"}
    if re.match(r"checker execution failed on testcase [0-9]+:", text):
        return {"code": "checker_execution_failed"}
    match = re.match(r"checker failed on testcase [0-9]+ \(exit (-?[0-9]{1,4})\):", text)
    if match:
        return {"code": "checker_exit", "exit_code": int(match[1])}
    if re.match(r"testcase [0-9]+ system error:", text):
        return {"code": "testcase_system_error"}
    return {"code": AGENT_CODES.get(text, "unclassified")}


def record_upload(store, uid, attempt, failure):
    # Called only after authentication and lease validation. A late response
    # from a previous attempt must not be attached to a reassigned job.
    if failure.code not in UPLOAD_CODES:
        return
    with store.connect(write=True) as db:
        db.execute("""
            INSERT INTO judge_job_incidents
            SELECT core_id,'upload',attempts,?,?,?,1 FROM jobs
            WHERE core_id=? AND attempts=? AND finished_at IS NULL
            ON CONFLICT(core_id,source) DO UPDATE SET
                code=excluded.code, http_status=excluded.http_status,
                occurred_at=excluded.occurred_at, attempt=excluded.attempt,
                occurrences=CASE WHEN attempt=excluded.attempt AND code=excluded.code
                    THEN occurrences+1 ELSE 1 END
        """, (failure.code, failure.status, time.time(), uid, attempt))


def record_bundle(db, service, uid, message, timestamp):
    # This is a *separate* operation, not proof that the compiler failed.
    # Never correlate a later rebuild or another service sharing the checker.
    code = BUNDLE_CODES.get(message)
    if code:
        db.execute("""
            INSERT OR IGNORE INTO judge_job_incidents
            SELECT core_id,'bundle',attempts,?,NULL,?,1 FROM jobs
            WHERE core_id=? AND service=? AND kind='judge-checker-build-v1'
              AND ? BETWEEN finished_at AND finished_at+300
        """, (code, timestamp, uid, service, timestamp))


def restore_bundle_evidence(db):
    # Preserve the evidence before retrying replaces prepared_checkers.job_id.
    rows = db.execute("""
        SELECT b.service,c.job_id,b.error,b.updated_at
        FROM prepared_bundles b JOIN prepared_checkers c ON c.key=b.checker_key
        WHERE b.state='failed' AND c.service=b.service
    """)
    for row in rows:
        record_bundle(db, *row)


def issues(db, ids, node_id=None):
    if not ids:
        return {}
    result = {}
    rows = db.execute("""
        SELECT j.core_id, j.status, substr(j.error,1,4096) AS error,
               i.code,i.source,i.http_status,i.occurred_at,i.occurrences
        FROM jobs j LEFT JOIN judge_job_incidents i
          ON i.core_id=j.core_id AND i.attempt=j.attempts
        WHERE j.core_id IN (SELECT value FROM json_each(?))
          AND (? IS NULL OR j.node_id=?)
          AND (j.status='failed' OR (j.status='completed' AND i.source='bundle'))
    """, (json.dumps(list(ids)), node_id, node_id))
    for row in rows:
        fields = result.setdefault(row["core_id"], {})
        if row["status"] == "failed" and "issue" not in fields:
            origin = "core" if row["error"] == "judge_lease_exhausted" else "agent"
            fields["issue"] = {"source": origin, **classify(row["error"])}
        if row["code"]:
            key = "related_issue" if row["source"] == "bundle" else "issue"
            if key == "issue" and fields[key]["code"] == "judge_lease_exhausted":
                continue
            fields[key] = {k: row[k] for k in (
                "source", "code", "http_status", "occurred_at", "occurrences"
            ) if row[k] is not None}
    return result


def annotate_logs(db, node_id, logs):
    # Restrict lookups to one ID per agent entry; never infer from a hash or a
    # short prefix. Node-only readers receive no actor or queue metadata.
    linked = {}
    for entry in logs:
        match = re.search(r"\b[0-9a-f]{32}\b", entry["message"])
        if match:
            linked.setdefault(match[0], []).append(entry)
    for uid, fields in issues(db, linked, node_id).items():
        for entry in linked[uid]:
            entry.update(fields)
    return logs

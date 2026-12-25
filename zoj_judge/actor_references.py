"""Private attribution identifiers supplied by authenticated producer services."""

from uuid import UUID

ACTOR_SCHEMA = """
CREATE TABLE IF NOT EXISTS judge_job_actors (
    core_id TEXT PRIMARY KEY REFERENCES jobs(core_id) ON DELETE CASCADE,
    account_id TEXT,
    source_job_id TEXT,
    CHECK ((account_id IS NULL) != (source_job_id IS NULL))
);
CREATE INDEX IF NOT EXISTS judge_actor_reference ON judge_job_actors(source_job_id)
    WHERE source_job_id IS NOT NULL;
"""


def identifier(value):
    try:
        return str(UUID(value)) if value is not None else None
    except ValueError:
        return None


def reference_from_headers(service, headers):
    if service == "contest":
        return None, identifier(headers.get("X-ZOJ-Source-Job-Id"))
    return identifier(headers.get("X-ZOJ-Actor-Account-Id")), None


def remember_reference(db, core_id, reference):
    if reference and any(reference):
        db.execute(
            "INSERT INTO judge_job_actors(core_id, account_id, source_job_id) VALUES(?,?,?) "
            "ON CONFLICT(core_id) DO NOTHING",
            (core_id, *reference),
        )


def attach_admin_references(db, queues):
    records = [
        record
        for queue in queues.values()
        for key in ("active_jobs", "recent_jobs")
        for record in queue[key]
    ]
    ids = {record["agent_job_id"] for record in records}
    if not ids:
        return
    rows = {
        row["core_id"]: row
        for row in db.execute(
            f"SELECT * FROM judge_job_actors WHERE core_id IN ({','.join('?' for _ in ids)})",
            tuple(ids),
        )
    }
    for record in records:
        row = rows.get(record["agent_job_id"])
        if row:
            if row["account_id"]:
                record["actor_account_id"] = row["account_id"]
            else:
                record["source_job_id"] = row["source_job_id"]

"""Persistent shared work queues and fenced leases for the judge agents."""

import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
from contextlib import contextmanager
from math import ceil
from pathlib import Path
from statistics import median
from uuid import uuid4

from . import archive, cold_cache, packed, progress_history
from . import diagnostics, history, inspection, storage
from .actor_references import ACTOR_SCHEMA, attach_admin_references, remember_reference
from .settings import SERVICES, Settings
from .standard_checkers import execution_assignment
from zoj_judge_formats.catalog import CATALOG_ID, CATALOG_DIGEST, assert_assignment_profile
from zoj_judge_formats.prepared import BUNDLE_PROTOCOL, CHECKER_PROTOCOL


ACTIVE = ("preparing", "judging", "running")
ACTIVE_SQL = "('preparing','judging','running')"
ARTIFACT_KEYS = {"input_url", "output_url", "bundle_url", "url"}
SCHEMA = """
CREATE TABLE IF NOT EXISTS queues (
    service TEXT PRIMARY KEY,
    paused INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS nodes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    slots INTEGER NOT NULL,
    free_slots INTEGER NOT NULL,
    running_jobs INTEGER NOT NULL DEFAULT 0,
    version TEXT NOT NULL,
    capabilities TEXT NOT NULL,
    revision TEXT,
    catalog_id TEXT,
    catalog_digest TEXT,
    runtime_profile_ids TEXT NOT NULL DEFAULT '[]',
    last_seen_at REAL NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    services_override TEXT,
    next_background TEXT NOT NULL DEFAULT 'problems'
);
CREATE TABLE IF NOT EXISTS jobs (
    core_id TEXT PRIMARY KEY,
    service TEXT NOT NULL,
    id TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    assignment TEXT NOT NULL,
    capabilities TEXT NOT NULL,
    queue TEXT NOT NULL,
    kind TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'waiting',
    attempts INTEGER NOT NULL DEFAULT 0,
    node_id TEXT REFERENCES nodes(id),
    lease_hash TEXT,
    lease_until REAL,
    node_name TEXT,
    agent_version TEXT,
    execution_revision TEXT,
    catalog_id TEXT,
    catalog_digest TEXT,
    runtime_profile_id TEXT,
    current INTEGER,
    total INTEGER,
    phase TEXT,
    evidence TEXT,
    result TEXT,
    result_file TEXT,
    result_size INTEGER NOT NULL DEFAULT 0,
    result_fingerprint TEXT,
    error TEXT,
    created_at REAL NOT NULL,
    first_assigned_at REAL,
    assigned_at REAL,
    judging_started_at REAL,
    updated_at REAL NOT NULL,
    finished_at REAL,
    UNIQUE(service, id)
);
CREATE INDEX IF NOT EXISTS judge_jobs_queue ON jobs(service, status, queue, created_at);
CREATE INDEX IF NOT EXISTS judge_waiting_normal ON jobs(status, queue, kind, service, core_id) WHERE status='waiting' AND queue='normal';
CREATE INDEX IF NOT EXISTS judge_waiting_priority ON jobs(service, status, CASE queue WHEN 'normal' THEN 0 ELSE 1 END, created_at, core_id) WHERE status='waiting';
CREATE INDEX IF NOT EXISTS judge_jobs_lease ON jobs(status, lease_until);
CREATE INDEX IF NOT EXISTS judge_jobs_node ON jobs(node_id, status);
CREATE INDEX IF NOT EXISTS judge_jobs_finished ON jobs(finished_at);
CREATE TABLE IF NOT EXISTS job_cancellations (
    service TEXT NOT NULL,
    id TEXT NOT NULL,
    cancelled_at REAL NOT NULL,
    PRIMARY KEY(service, id)
);
CREATE TABLE IF NOT EXISTS artifacts (
    service TEXT NOT NULL,
    hash TEXT NOT NULL,
    size INTEGER NOT NULL,
    updated_at REAL NOT NULL,
    PRIMARY KEY(service, hash)
);
CREATE TABLE IF NOT EXISTS job_artifacts (
    core_id TEXT NOT NULL REFERENCES jobs(core_id) ON DELETE CASCADE,
    service TEXT NOT NULL,
    hash TEXT NOT NULL,
    PRIMARY KEY(core_id, hash),
    FOREIGN KEY(service, hash) REFERENCES artifacts(service, hash)
);
CREATE INDEX IF NOT EXISTS judge_jobs_result_sizes ON jobs(service, result_size);
CREATE INDEX IF NOT EXISTS judge_artifact_sizes ON artifacts(service, size);
CREATE INDEX IF NOT EXISTS judge_waiting_counts ON jobs(service, status, kind) WHERE status='waiting';
CREATE INDEX IF NOT EXISTS judge_artifact_refs ON job_artifacts(service, hash);
CREATE TABLE IF NOT EXISTS node_logs (
    id INTEGER PRIMARY KEY,
    node_id TEXT NOT NULL REFERENCES nodes(id),
    level TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS judge_node_logs ON node_logs(node_id, id);
"""


class JudgeError(Exception):
    def __init__(self, status: int, code: str):
        super().__init__(code)
        self.status, self.code = status, code


def dump(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def authorized(provided, expected):
    return bool(expected and hmac.compare_digest(provided.encode(), expected.get_secret_value().encode()))


def artifact_link(core_id, checksum, lease_hash):
    return hmac.new(lease_hash.encode(), f"{core_id}/{checksum}".encode(), hashlib.sha256).hexdigest()


def rewrite_urls(payload, transform):
    if isinstance(payload, list):
        return [rewrite_urls(value, transform) for value in payload]
    if isinstance(payload, dict):
        return {
            key: transform(value) if key in ARTIFACT_KEYS and value is not None else rewrite_urls(value, transform)
            for key, value in payload.items()
        }
    return payload


def public(row, *, include_result=True):
    assignment = json.loads(row["assignment"]) if "assignment" in row.keys() else {}
    reference = assignment.get("reference_output") or (row["reference_output"] if "reference_output" in row.keys() else False)
    commands = (assignment.get("command_count") if row["kind"] == "editor-tool-batch-v1" else
                len(assignment["testcases"]) if reference and "testcases" in assignment else None)
    if commands is None and "command_count" in row.keys():
        commands = row["command_count"]
    return {
        "kind_label": ({'judge-checker-build-v1':'검사기 컴파일','judge-disk-bundle-v1':'번들 준비'}.get(row['kind'])
                       or ("정답 생성" if reference else "에디터 실행" if row["kind"] != "judge" else "채점")),
        "command_count": commands,
        "id": row["id"], "service": row["service"], "kind": row["kind"], "queue": row["queue"],
        "status": row["status"], "progress_current": row["current"], "progress_total": row["total"],
        "progress_phase": row["phase"], "node_name": row["node_name"], "agent_version": row["agent_version"],
        "execution_revision": row["execution_revision"], "created_at": row["created_at"],
        "catalog_id": row["catalog_id"], "catalog_digest": row["catalog_digest"],
        "runtime_profile_id": row["runtime_profile_id"],
        "updated_at": row["updated_at"], "finished_at": row["finished_at"], "attempts": row["attempts"],
        "result_available": bool(row["result"] or row["result_file"]),
        **({"error": row["error"], "result": json.loads(row["result"]) if row["result"] else None,
            "testcase_results": json.loads(row["evidence"]) if row["evidence"] else []} if include_result else {}),
    }


def cancellation_receipt(service, job_id, cancelled_at):
    # No invented job, source, runtime or result is stored for a cancellation
    # that arrives before its operation is created.
    return {"id": job_id, "service": service, "status": "cancelled",
            "kind": None, "queue": None, "attempts": 0,
            "created_at": None, "updated_at": cancelled_at, "finished_at": cancelled_at,
            "result_available": False, "result": None, "testcase_results": [],
            "cancelled_before_create": True}


ADMIN_TABLES = "jobs LEFT JOIN judge_cache_wait AS w USING(core_id)"
ADMIN_BASE_COLUMNS = """core_id, node_id, id, service, kind, queue, status, current, total, phase,
    node_name, agent_version, execution_revision, catalog_id,catalog_digest,runtime_profile_id,
    created_at, first_assigned_at, assigned_at,
    judging_started_at, updated_at, jobs.finished_at, attempts,
    result_file IS NOT NULL AS result_file, result IS NOT NULL AS result,
    (SELECT details FROM judge_job_info WHERE core_id=jobs.core_id) AS info,
    (SELECT json_group_array(json_object('started_at',r.started_at,'finished_at',r.finished_at,
        'outcome',r.outcome,'size',r.size)) FROM judge_restores r
        WHERE r.service=jobs.service AND r.job_id=jobs.id) AS restores,
    w.started_at AS cache_start,w.finished_at AS cache_end,w.outcome AS cache_outcome"""
ADMIN_JOB_COLUMNS = ADMIN_BASE_COLUMNS + """,
    json_extract(assignment,'$.reference_output') AS reference_output,
    CASE WHEN kind='editor-tool-batch-v1' THEN json_extract(assignment,'$.command_count')
         WHEN json_extract(assignment,'$.reference_output') THEN json_array_length(assignment,'$.testcases')
    END AS command_count"""


def admin_job(row):
    return {**public(row, include_result=False), "agent_job_id": row["core_id"], "node_id": row["node_id"],
            "first_assigned_at": row["first_assigned_at"], "assigned_at": row["assigned_at"],
            "judging_started_at": row["judging_started_at"],
            **({"restores": json.loads(row["restores"])} if row["restores"] != "[]" else {}),
            **(json.loads(row["info"]) if row["info"] else {}),
            **({"cache_timing": {"started_at": row["cache_start"], "finished_at": row["cache_end"],
                                 "outcome": row["cache_outcome"]}} if row["cache_start"] is not None else {})}


class Store:
    def __init__(self, settings: Settings):
        self.settings = settings
        from .prepared import Prepared
        self.prepared = Prepared(self)
        self._audit_due = time.monotonic() + 3600

    @contextmanager
    def connect(self, *, write=False):
        db = sqlite3.connect(self.settings.database_path, timeout=10)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys = ON")
        try:
            with db:
                if write:
                    db.execute("BEGIN IMMEDIATE")
                yield db
        finally:
            db.close()

    def initialize(self):
        self.settings.database_path.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
        try:
            file_descriptor = os.open(self.settings.database_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        except FileExistsError:
            pass
        else:
            os.close(file_descriptor)
        self.settings.artifact_dir.mkdir(parents=True, mode=0o700, exist_ok=True)
        for folder in (*SERVICES, "results", "incoming"):
            (self.settings.artifact_dir / folder).mkdir(mode=0o700, exist_ok=True)
        with self.connect() as db:
            db.execute("PRAGMA journal_mode = WAL")
            db.executescript(SCHEMA + storage.SCHEMA + packed.SCHEMA + ACTOR_SCHEMA + history.SCHEMA + progress_history.SCHEMA + diagnostics.SCHEMA + inspection.SCHEMA)
            db.executescript(archive.SCHEMA)
            if self.settings.archive_socket:
                db.executescript(archive.GUARD)
            db.execute("""INSERT OR IGNORE INTO job_cancellations(service,id,cancelled_at)
                          SELECT service,id,COALESCE(finished_at,updated_at) FROM jobs WHERE status='cancelled'""")
            db.executemany("INSERT OR IGNORE INTO queues(service) VALUES (?)", [(item,) for item in SERVICES])
        with self.connect(write=True) as db:
            columns = {row["name"] for row in db.execute("PRAGMA table_info(nodes)")}
            if "enabled" not in columns:
                db.execute("ALTER TABLE nodes ADD COLUMN enabled INTEGER NOT NULL DEFAULT 1")
            if "services_override" not in columns:
                db.execute("ALTER TABLE nodes ADD COLUMN services_override TEXT")
            for column, declaration in (("catalog_id", "TEXT"), ("catalog_digest", "TEXT"),
                                        ("runtime_profile_ids", "TEXT NOT NULL DEFAULT '[]'")):
                if column not in columns:
                    db.execute(f"ALTER TABLE nodes ADD COLUMN {column} {declaration}")
            job_columns = {row["name"] for row in db.execute("PRAGMA table_info(jobs)")}
            for column in ("first_assigned_at", "assigned_at", "judging_started_at"):
                if column not in job_columns:
                    db.execute(f"ALTER TABLE jobs ADD COLUMN {column} REAL")
            for column in ("catalog_id", "catalog_digest", "runtime_profile_id"):
                if column not in job_columns:
                    db.execute(f"ALTER TABLE jobs ADD COLUMN {column} TEXT")
        storage.reconcile(self, initialize=True)
        storage.retire(self)
        self.prepared.initialize()

    def node(self, db, node_id, secret):
        node = db.execute("SELECT * FROM nodes WHERE id = ?", (node_id,)).fetchone()
        if not node:
            raise JudgeError(404, "node_not_found")
        if not authorized(secret, self.settings.node_secrets.get(node["name"])):
            raise JudgeError(403, "node_secret_invalid")
        return node

    def register(self, data):
        if not authorized(data.node_secret, self.settings.node_secrets.get(data.node_name)):
            raise JudgeError(403, "node_secret_invalid")
        with self.connect(write=True) as db:
            node = db.execute("""
                INSERT INTO nodes(id, name, slots, free_slots, version, capabilities, revision,
                                  catalog_id, catalog_digest, runtime_profile_ids, last_seen_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(name) DO UPDATE SET slots = excluded.slots, free_slots = excluded.free_slots,
                    version = excluded.version, capabilities = excluded.capabilities, revision = excluded.revision,
                    catalog_id=excluded.catalog_id, catalog_digest=excluded.catalog_digest,
                    runtime_profile_ids=excluded.runtime_profile_ids, last_seen_at = excluded.last_seen_at
                RETURNING id
            """, (uuid4().hex, data.node_name, data.total_slots, data.total_slots, data.agent_version,
                  dump(sorted(set(data.execution_capabilities))), data.execution_revision,
                  data.catalog_id, data.catalog_digest, dump(data.runtime_profile_ids), time.time())).fetchone()
            return {"judge_node_id": node["id"], "heartbeat_interval_seconds": 2}

    def heartbeat(self, node_id, data):
        with self.connect(write=True) as db:
            self.node(db, node_id, data.node_secret)
            db.execute("""
                UPDATE nodes SET slots = ?, free_slots = ?, running_jobs = ?, version = COALESCE(?, version), last_seen_at = ?
                WHERE id = ?
            """, (data.total_slots, data.free_slots, data.running_job_count, data.agent_version, time.time(), node_id))
        return {"judge_node_id": node_id}

    def record_logs(self, node_id, data):
        with self.connect(write=True) as db:
            self.node(db, node_id, data.node_secret)
            now = time.time()
            db.executemany("INSERT INTO node_logs(node_id,level,message,created_at) VALUES (?,?,?,?)", [
                (node_id, item.level, item.message.replace(data.node_secret, "[redacted]"), now) for item in data.logs
            ])
            db.execute("""
                DELETE FROM node_logs WHERE node_id = ? AND id IN (
                    SELECT id FROM node_logs WHERE node_id = ? ORDER BY id DESC LIMIT -1 OFFSET 200
                )
            """, (node_id, node_id))
        return {"accepted": len(data.logs)}

    def list_node_logs(self, node_id, limit):
        with self.connect() as db:
            if db.execute("SELECT 1 FROM nodes WHERE id=?", (node_id,)).fetchone() is None:
                raise JudgeError(404, "node_not_found")
            rows = db.execute("""
                SELECT id, level, message, created_at FROM node_logs
                WHERE node_id=? ORDER BY id DESC LIMIT ?
            """, (node_id, limit))
            return diagnostics.annotate_logs(db, node_id, [dict(row) for row in rows])

    def artifact_path(self, service, checksum):
        return self.settings.artifact_dir / service / checksum

    def artifact_exists(self, service, checksum, *, job_id=None):
        if checksum not in self.cached_artifacts(service, [checksum], job_id=job_id):
            raise JudgeError(404, "artifact_not_available")

    def cached_artifacts(self, service, hashes, *, job_id=None):
        """Report intact standalone files and indexed members of local bundles."""
        if not hashes:
            return {}
        now = time.time()
        with self.connect() as db:
            files = packed.locate(self, db, service, hashes)
        # Verify container identities outside a writer transaction. A damaged
        # hot archive must not mask a sound HDD copy or the service original.
        archives = {a for _, a in files.values() if a}
        if archives:
            with self.connect() as db:
                lengths = dict(db.execute("""SELECT hash,size FROM artifacts WHERE service=?
                    AND hash IN (SELECT value FROM json_each(?))""", (service, dump(list(archives)))))
        for archive in archives:
            if archive not in lengths or not storage.verified(self, service, archive, lengths[archive]):
                with self.connect(write=True) as db:
                    db.execute("""UPDATE prepared_bundles SET state='evicted',hash=NULL,size=NULL
                        WHERE service=? AND hash=? AND state='ready'""", (service, archive))
                files = {h: f for h, f in files.items() if f[1] != archive}
        missing = set(hashes) - files.keys()
        if missing and self.settings.prepared_artifacts_enabled:
            cold_cache.promote(self, service, missing, job_id=job_id)
            with self.connect() as db:
                files.update(packed.locate(self, db, service, missing))
        with self.connect() as db:
            cutoff = now - min(3600, self.settings.artifact_retention_seconds // 2)
            stale = [h for (h,) in db.execute("""SELECT hash FROM artifacts WHERE service=?
                AND hash IN (SELECT value FROM json_each(?)) AND updated_at<?
                AND NOT EXISTS (SELECT 1 FROM bundle_members m
                    WHERE m.service=artifacts.service AND m.hash=artifacts.hash)""",
                (service, dump(list(files)), cutoff))]
        if stale:
            with self.connect(write=True) as db:
                db.execute("""UPDATE artifacts SET updated_at=? WHERE service=?
                    AND hash IN (SELECT value FROM json_each(?)) AND updated_at<?""",
                    (now, service, dump(stale), now))
        return {h: size for h, (size, _) in files.items()}

    def shared_usage(self, db, *, bundles=None):
        gross = db.execute("SELECT COALESCE(SUM(artifacts+results),0) FROM judge_usage").fetchone()[0]
        return max(0, gross - (self.prepared.usage(db) if bundles is None else bundles))

    def check_capacity(self, db, size, kind):
        # Shared SSD bundles already have their own LRU budget. Resolve their
        # size only when the unadjusted counter might reject the upload.
        limit = self.settings.shared_storage_bytes
        gross = db.execute("SELECT SUM(artifacts+results) FROM judge_usage").fetchone()[0]
        if gross + size > limit and self.shared_usage(db) + size > limit:
            raise JudgeError(507, kind + "_quota_exceeded")

    def store_artifact(self, service, checksum, source: Path, size, *, bundle=False, replace=False, activate=None):
        retired = False
        with self.connect(write=True) as db:
            entry = db.execute("SELECT size FROM artifacts WHERE service=? AND hash=?", (service, checksum)).fetchone()
            if bundle:
                retired = self.prepared.make_room(db, size, service=service, checksum=checksum)
            elif not entry:
                self.check_capacity(db, size, "artifact")
            target = self.artifact_path(service, checksum)
            if entry and entry['size'] != size:
                raise JudgeError(409, "artifact_size_conflict")
            if bundle or replace or not entry or not target.is_file() or target.stat().st_size != size:
                if not storage.headroom(self.settings.artifact_dir):
                    raise JudgeError(507, "artifact_storage_low")
                os.replace(source, self.artifact_path(service, checksum))
            db.execute("""
                INSERT INTO artifacts(service, hash, size, updated_at) VALUES(?,?,?,?)
                ON CONFLICT(service,hash) DO UPDATE SET updated_at=excluded.updated_at
            """, (service, checksum, size, time.time()))
            if activate:
                # Bundle admission and quota accounting share the same writer
                # transaction, including concurrent HDD promotions.
                activate(db)
        if retired:
            storage.retire(self)
        return {"sha256": checksum, "size": size}

    def create(self, service, data, hashes, actor_reference=None, *, solution_name=None, problem_label=None):
        try:
            assert_assignment_profile(data.assignment)
        except (ValueError, TypeError, KeyError) as error:
            raise JudgeError(422, "runtime_profile_mismatch") from error
        body = dump(data.model_dump())
        fingerprint = digest(body)
        execution = data.assignment
        if self.settings.prepared_artifacts_enabled:
            execution = execution_assignment(service, execution)
        assignment = dump(execution)
        with self.connect(write=True) as db:
            row = self.find(db, service, data.id, required=False)
            if row:
                if not hmac.compare_digest(row["fingerprint"], fingerprint):
                    raise JudgeError(409, "job_conflict")
                remember_reference(db, row["core_id"], actor_reference)
                return public(row)
            cancelled = db.execute("SELECT cancelled_at FROM job_cancellations WHERE service=? AND id=?",
                                   (service, data.id)).fetchone()
            if cancelled:
                return cancellation_receipt(service, data.id, cancelled["cancelled_at"])
            # Internal preparation does not consume submission capacity. Keep
            # counting caller-supplied bulk work, just as queue_status does.
            pending = db.execute("""
                SELECT COUNT(*) FROM jobs WHERE service=? AND status='waiting'
                  AND kind NOT IN ('judge-checker-build-v1','judge-disk-bundle-v1')
            """, (service,)).fetchone()[0]
            if pending >= self.settings.pending_capacity(service):
                raise JudgeError(429, "queue_capacity_exceeded")
            now = time.time()
            core_id = uuid4().hex
            checker_key,bundle_key = self.prepared.register(db,service,execution)
            row = db.execute("""
                INSERT INTO jobs(core_id, service, id, fingerprint, assignment, capabilities, queue, kind,
                                 catalog_id,catalog_digest,runtime_profile_id,created_at,updated_at)
                VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *
            """, (core_id, service, data.id, fingerprint, assignment, dump(data.required_capabilities),
                  data.queue, data.assignment.get("task_type", "judge"), data.assignment["catalog_id"],
                  data.assignment["catalog_digest"], data.assignment["runtime_profile_id"], now, now)).fetchone()
            packed.pin(self, db, service, core_id, hashes)
            if checker_key or bundle_key:
                db.execute('INSERT INTO prepared_dependencies(core_id,service,checker_key,bundle_key) VALUES(?,?,?,?)',
                           (core_id,service,checker_key,bundle_key))
            if service == "problems" and problem_label:
                from .cache_inventory import label
                label(db, service, bundle_key, *problem_label)
            history.remember(db, core_id, data.assignment, solution_name, service=service, problem_label=problem_label)
            remember_reference(db, core_id, actor_reference)
            return public(row)

    def find(self, db, service, job_id, *, required=True):
        row = db.execute("SELECT * FROM jobs WHERE service=? AND id=?", (service, job_id)).fetchone()
        if required and row is None:
            raise JudgeError(404, "job_not_found")
        return row

    def status(self, service, job_id):
        with self.connect() as db:
            row = self.find(db, service, job_id, required=False)
            if row:
                return public(row)
            cancelled = db.execute("SELECT cancelled_at FROM job_cancellations WHERE service=? AND id=?",
                                   (service, job_id)).fetchone()
            if cancelled:
                return cancellation_receipt(service, job_id, cancelled["cancelled_at"])
            raise JudgeError(404, "job_not_found")

    def cancellation_status(self, service, job_id):
        with self.connect() as db:
            row = db.execute("SELECT cancelled_at FROM job_cancellations WHERE service=? AND id=?",
                             (service, job_id)).fetchone()
            return cancellation_receipt(service, job_id, row["cancelled_at"]) if row else None

    def cancel(self, service, job_id):
        with self.connect(write=True) as db:
            row = self.find(db, service, job_id, required=False)
            if row is None or row["status"] in ("waiting", "cancelled", *ACTIVE):
                db.execute("INSERT OR IGNORE INTO job_cancellations(service,id,cancelled_at) VALUES(?,?,?)",
                           (service, job_id, time.time()))
            if row is None:
                cancelled = db.execute("SELECT cancelled_at FROM job_cancellations WHERE service=? AND id=?",
                                       (service, job_id)).fetchone()
                return cancellation_receipt(service, job_id, cancelled["cancelled_at"])
            if row["status"] == "waiting" or row["status"] in ACTIVE:
                now = time.time()
                row = db.execute("""
                    UPDATE jobs SET status='cancelled', lease_hash=NULL, lease_until=NULL, assignment='{}',
                        finished_at=?, updated_at=? WHERE core_id=? RETURNING *
                """, (now, now, row["core_id"])).fetchone()
                db.execute("DELETE FROM job_artifacts WHERE core_id=?", (row["core_id"],))
            return public(row)

    def pause(self, service, paused):
        with self.connect(write=True) as db:
            db.execute("UPDATE queues SET paused=? WHERE service=?", (paused, service))
        return {"service": service, "paused": paused, "active_limit": self.limit(service)}

    def node_services(self, node):
        configured = node["services_override"]
        if configured is not None:
            return json.loads(configured)
        return list(self.settings.node_pools.get(node["name"], SERVICES))

    def update_node(self, node_id, enabled, services):
        with self.connect(write=True) as db:
            node = db.execute("""
                UPDATE nodes SET enabled=COALESCE(?, enabled), services_override=COALESCE(?, services_override)
                WHERE id=? RETURNING *
            """, (enabled, dump(services) if services is not None else None, node_id)).fetchone()
            if node is None:
                raise JudgeError(404, "node_not_found")
        return {"id": node_id, "enabled": bool(node["enabled"]), "services": self.node_services(node)}

    def limit(self, service):
        return self.settings.concurrent_limits.get(service, 1024)

    def reserved_slots(self, node, assigned):
        return min(self.settings.contest_reserved_slots, max(node["slots"] - 1, 0)) if "contest" in assigned else 0

    def recover(self, db, now):
        db.execute(f"""
            UPDATE jobs SET status='waiting', node_id=NULL, node_name=NULL, agent_version=NULL,
                execution_revision=NULL, lease_hash=NULL, lease_until=NULL, current=NULL, total=NULL,
                phase=NULL, evidence=NULL, assigned_at=NULL, judging_started_at=NULL, updated_at=?
            WHERE status IN {ACTIVE_SQL} AND lease_until <= ? AND attempts < ?
        """, (now, now, self.settings.max_attempts))
        expired = db.execute(f"""
            UPDATE jobs SET status='failed', lease_hash=NULL, lease_until=NULL, assignment='{{}}',
                finished_at=?, updated_at=?, error='judge_lease_exhausted',
                result=CASE WHEN kind='judge' THEN '{{"final_status":"system_error","judge_message":"Judge lease expired repeatedly."}}' ELSE NULL END
            WHERE status IN {ACTIVE_SQL} AND lease_until <= ? RETURNING core_id
        """, (now, now, now)).fetchall()
        db.executemany("DELETE FROM job_artifacts WHERE core_id=?", [(row["core_id"],) for row in expired])

    def claim(self, node_id, secret, max_count, job_ids=None):
        # Service-local IDs can collide across services. Only global lease IDs
        # restrict selection, inside the same transaction as every other gate.
        job_filter = ""
        job_parameters = ()
        if job_ids is not None:
            if (type(job_ids) is not list or not 1 <= len(job_ids) <= 100
                    or any(type(value) is not str or re.fullmatch(r"[0-9a-f]{32}", value) is None
                           for value in job_ids)):
                raise JudgeError(422, "invalid_claim_filter")
            job_filter = " AND core_id IN (SELECT value FROM json_each(?))"
            job_parameters = (dump(sorted(set(job_ids))),)
        with self.connect() as db:
            node = self.node(db, node_id, secret)
            if not node["enabled"]:
                return []
            due = db.execute(f"""
                SELECT 1 FROM jobs WHERE status='waiting' OR (status IN {ACTIVE_SQL} AND lease_until <= ?) LIMIT 1
            """, (time.time(),)).fetchone()
            if not due:
                return []
        with self.connect(write=True) as db:
            now = time.time()
            node = self.node(db, node_id, secret)
            if not node["enabled"]:
                return []
            self.recover(db, now)
            assigned = set(self.node_services(node))
            eligible = assigned - {row["service"] for row in db.execute("SELECT service FROM queues WHERE paused=1")}
            if self.settings.core_checker_slots:
                job_filter += " AND kind!='judge-checker-build-v1'"
            actual = {row["service"]: row["n"] for row in db.execute(f"""
                SELECT service,COUNT(*) AS n FROM jobs WHERE node_id=? AND status IN {ACTIVE_SQL} GROUP BY service
            """, (node_id,))}
            total = {row["service"]: row["n"] for row in db.execute(f"""
                SELECT service,COUNT(*) AS n FROM jobs WHERE status IN {ACTIVE_SQL} AND node_id IS NOT NULL GROUP BY service
            """)}
            # The claim reports current local capacity after completed work is
            # harvested; the previous heartbeat can still report zero slots.
            # This write transaction fences leases against actual active work.
            capacity = min(max_count, self.settings.claim_batch_limit, node["slots"] - sum(actual.values()))
            reserved = self.reserved_slots(node, assigned)
            background = actual.get("editor", 0) + actual.get("problems", 0)
            next_background = node["next_background"]
            claimed = []
            claim_size = 0
            for _ in range(capacity):
                other = "editor" if next_background == "problems" else "problems"
                for service in ("contest", next_background, other):
                    if service not in eligible or total.get(service, 0) >= self.limit(service):
                        continue
                    if service != "contest" and background >= node["slots"] - reserved:
                        continue
                    row = db.execute(f"""
                        SELECT * FROM jobs WHERE service=? AND status='waiting'
                          AND NOT EXISTS(SELECT 1 FROM prepared_targets t WHERE t.core_id=jobs.core_id AND t.node_id<>?)
                          AND (kind NOT IN ('judge-checker-build-v1','judge-disk-bundle-v1')
                            OR (kind='judge-checker-build-v1' AND EXISTS(
                              SELECT 1 FROM prepared_checkers pc JOIN prepared_dependencies pd ON pd.checker_key=pc.key
                              JOIN jobs foreground ON foreground.core_id=pd.core_id
                              WHERE pc.job_id=jobs.core_id AND foreground.status='waiting' AND foreground.queue='normal'))
                            OR NOT EXISTS(SELECT 1 FROM jobs foreground JOIN queues fq ON fq.service=foreground.service
                              WHERE foreground.status='waiting' AND foreground.queue='normal' AND fq.paused=0
                                AND foreground.kind NOT IN ('judge-checker-build-v1','judge-disk-bundle-v1')))
                          AND NOT EXISTS(SELECT 1 FROM judge_cache_gate g WHERE g.core_id=jobs.core_id AND g.blocked)
                          AND (?=1 OR (kind!='editor-tool-batch-v1'
                               AND COALESCE(json_extract(assignment,'$.reference_output_batch'),0)!=1))
                          AND catalog_id=? AND catalog_digest=?
                          AND runtime_profile_id IN (SELECT value FROM json_each(?)) AND NOT EXISTS (
                            SELECT 1 FROM json_each(jobs.capabilities) AS required
                            WHERE required.value NOT IN (SELECT value FROM json_each(?))
                        ){job_filter} ORDER BY CASE queue WHEN 'normal' THEN 0 ELSE 1 END, created_at, core_id LIMIT 1
                    """, (service, node_id, node["slots"], node["catalog_id"], node["catalog_digest"], node["runtime_profile_ids"],
                          node["capabilities"], *job_parameters)).fetchone()
                    if row:
                        break
                else:
                    break
                size = len(row["assignment"].encode())
                if claimed and claim_size + size > self.settings.max_assignment_bytes:
                    break
                claim_size += size
                token = secrets.token_urlsafe(32)
                lease_hash = digest(token)
                status = "running" if row["kind"] in {"editor-execute-v1", "editor-tool-batch-v1"} else "preparing"
                db.execute("""
                    UPDATE jobs SET status=?,node_id=?,node_name=?,agent_version=?,execution_revision=?,
                       lease_hash=?,lease_until=?,first_assigned_at=CASE WHEN attempts=0 THEN ? ELSE first_assigned_at END,
                       assigned_at=?,attempts=attempts+1,updated_at=? WHERE core_id=?
                """, (status, node_id, node["name"], node["version"], node["revision"], lease_hash,
                      now + self.settings.lease_seconds, now, now, now, row["core_id"]))
                total[service] = total.get(service, 0) + 1
                if service != "contest":
                    background += 1
                    next_background = "editor" if service == "problems" else "problems"

                def resolve(value):
                    if not value.startswith("artifact://"):
                        return value
                    checksum = value.removeprefix("artifact://")
                    url = f"{self.settings.public_origin}/api/internal/judge/jobs/{row['core_id']}/artifacts/{checksum}"
                    return f"{url}?ticket={artifact_link(row['core_id'], checksum, lease_hash)}"

                assignment = self.prepared.attach(db,row,json.loads(row['assignment']))
                if row["service"] == "contest" and isinstance(assignment.get("problem"), dict):
                    assignment["problem"].pop("contest_title", None)
                assignment.pop("operator_capture", None)
                if row["kind"] == "judge" and inspection.enabled(row["service"], assignment):
                    assignment["operator_capture"] = True
                claimed.append({**rewrite_urls(assignment, resolve), "judge_job_id": row["core_id"], "lease_token": token})
            if claimed:
                db.execute("UPDATE nodes SET next_background=? WHERE id=?", (next_background, node_id))
            return claimed

    def leased(self, db, core_id, node_secret, token, *, finished=False):
        row = db.execute("SELECT * FROM jobs WHERE core_id=?", (core_id,)).fetchone()
        if row is None:
            raise JudgeError(404, "job_not_found")
        if not row["node_id"]:
            raise JudgeError(409, "lease_conflict")
        self.node(db, row["node_id"], node_secret)
        if not row["lease_hash"] or not hmac.compare_digest(row["lease_hash"], digest(token)):
            raise JudgeError(409, "lease_conflict")
        if finished and row["result_fingerprint"]:
            return row
        if row["status"] not in ACTIVE or row["lease_until"] <= time.time():
            raise JudgeError(409, "lease_conflict")
        return row

    def renew(self, core_id, node_secret, token):
        with self.connect(write=True) as db:
            self.leased(db, core_id, node_secret, token)
            now = time.time()
            db.execute("UPDATE jobs SET lease_until=? WHERE core_id=?", (now + self.settings.lease_seconds, core_id))
        return {"accepted": True}

    def progress(self, core_id, data):
        with self.connect(write=True) as db:
            row = self.leased(db, core_id, data.node_secret, data.lease_token)
            if row["kind"] != "judge":
                raise JudgeError(409, "job_kind_conflict")
            now = time.time()
            current = max((value for value in (row["current"], data.progress_current) if value is not None), default=None)
            total = data.progress_total if data.progress_total is not None else row["total"]
            if current is not None and total is not None and current > total:
                raise JudgeError(422, "invalid_progress")
            status = "judging" if "judging" in (row["status"], data.status) else "preparing"
            judging_started_at = now if status == "judging" and row["status"] == "preparing" else row["judging_started_at"]
            evidence = row["evidence"]
            incoming = [*(data.testcase_results or []), *([data.testcase_result] if data.testcase_result else [])]
            if incoming:
                by_order = {case["index"]: case for case in (json.loads(evidence) if evidence else [])}
                # Full reference output is returned in the final result. Keeping
                # it out of progress keeps heartbeats small for large test data.
                by_order.update({case.index: case.model_dump(exclude={"output_base64"}, exclude_unset=True) for case in incoming})
                evidence = dump([by_order[index] for index in sorted(by_order)])
                if len(evidence.encode()) > self.settings.max_assignment_bytes:
                    raise JudgeError(413, "progress_evidence_too_large")
            progress_history.record(db, row, data, now)
            db.execute("""
                UPDATE jobs SET status=?,current=?,total=?,phase=?,evidence=?,judging_started_at=?,updated_at=?,lease_until=?
                WHERE core_id=?
            """, (status, current, total, data.progress_phase, evidence, judging_started_at,
                  now, now + self.settings.lease_seconds, core_id))
        return {"accepted": True}

    def finish(self, core_id, node_secret, token, *, kind, value, error=None, raw_file=None,
               raw_size=0, raw_fingerprint=None, performance=None, operator_cases=None, failed_orders=None):
        payload = dump(value) if value is not None else None
        fingerprint = raw_fingerprint or digest(dump({"result": value, "error": error}))
        with self.connect(write=True) as db:
            row = self.leased(db, core_id, node_secret, token, finished=True)
            if row["kind"] != kind:
                raise JudgeError(409, "job_kind_conflict")
            if row["result_fingerprint"]:
                if not hmac.compare_digest(row["result_fingerprint"], fingerprint):
                    raise JudgeError(409, "lease_conflict")
                return {"accepted": True}
            now = time.time()
            result_file = None
            if raw_file is not None:
                result_file = core_id + "-" + fingerprint + ".json"
                self.check_capacity(db, raw_size, "result")
                os.replace(raw_file, self.settings.artifact_dir / "results" / result_file)
            if payload and len(payload.encode()) > self.settings.inline_result_bytes and raw_file is not None:
                payload = None
            if kind == "judge":
                inspection.save(db, row, operator_cases, failed_orders if failed_orders is not None else inspection.failures(value))
            if kind == "judge" and performance is not None:
                db.execute("INSERT INTO judge_performance(core_id, metrics) VALUES (?, ?)",
                           (core_id, dump(performance)))
            # ICPC agents throttle progress and return before reporting the
            # first failed case. Resolve its original order within this batch
            # before discarding the assignment. Do not invent progress points.
            current, total = row["current"], row["total"]
            if (kind == "judge" and row["service"] in {"problems", "contest"} and not error
                    and value and value.get("failed_testcase_order") is not None
                    and value.get("final_status") not in {"accepted", "system_error", "compile_error"}):
                assignment = json.loads(row["assignment"])
                if assignment.get("scoring_mode") == "icpc" and not assignment.get("collect_all_results"):
                    cases = assignment.get("testcases") or []
                    failed = value["failed_testcase_order"]
                    for position, case in enumerate(cases, 1):
                        if case.get("display_order") == failed:
                            current, total = position, len(cases)
                            break
            db.execute("""
                UPDATE jobs SET status=?, result=?, result_file=?, result_size=?, result_fingerprint=?, error=?,
                    current=?, total=?,
                    assignment='{}', evidence=NULL, phase=NULL, lease_until=NULL, finished_at=?, updated_at=? WHERE core_id=?
            """, ("failed" if error else "completed", payload, result_file, raw_size, fingerprint, error, current, total, now, now, core_id))
            db.execute("DELETE FROM job_artifacts WHERE core_id=?", (core_id,))
        return {"accepted": True}

    def result(self, service, job_id):
        with self.connect() as db:
            row = self.find(db, service, job_id)
            if row["result_file"]:
                return self.settings.artifact_dir / "results" / row["result_file"]
            if row["result"]:
                return {"result": json.loads(row["result"])}
            raise JudgeError(404, "result_not_available")

    def download(self, core_id, checksum, ticket):
        with self.connect() as db:
            row = db.execute("""
                SELECT jobs.service, status, lease_hash, lease_until, f.archive FROM jobs
                LEFT JOIN packed_job_files f ON f.core_id=jobs.core_id AND f.hash=?
                WHERE jobs.core_id=? AND (f.archive IS NOT NULL OR EXISTS(
                    SELECT 1 FROM job_artifacts a WHERE a.core_id=jobs.core_id AND a.hash=?))
            """, (checksum, core_id, checksum)).fetchone()
            if not row or row["status"] not in ACTIVE or row["lease_until"] <= time.time():
                raise JudgeError(404, "artifact_not_available")
            expected = artifact_link(core_id, checksum, row["lease_hash"])
            if not hmac.compare_digest(ticket, expected):
                raise JudgeError(403, "artifact_access_denied")
            path = self.artifact_path(row["service"], row["archive"] or checksum)
            if not path.is_file():
                raise JudgeError(404, "artifact_not_available")
            return packed.Member(path, checksum) if row["archive"] else path

    def online(self, node, now):
        return node["name"] in self.settings.node_secrets and node["last_seen_at"] >= now - self.settings.node_online_seconds

    @staticmethod
    def catalog_ready(node):
        return node["catalog_id"] == CATALOG_ID and node["catalog_digest"] == CATALOG_DIGEST

    def capabilities(self, service):
        now = time.time()
        with self.connect() as db:
            online = [dict(node) for node in db.execute("SELECT * FROM nodes") if self.online(node, now)
                      and node["enabled"] and service in self.node_services(node) and self.catalog_ready(node)]
        editor_runtime = {"editor-execute-v1", "editor-zoj-runtime-v1"}
        editor_nodes = [node for node in online if editor_runtime <= set(json.loads(node["capabilities"])) and node["revision"]]
        batch_nodes = [node for node in editor_nodes if node["slots"] == 1 and "editor-tool-batch-v1" in json.loads(node["capabilities"])]
        revision = digest(dump(sorted((node["version"], node["revision"]) for node in editor_nodes)))[:20]
        node_capabilities = [set(json.loads(node["capabilities"])) for node in online]
        from zoj_judge_formats.snapshot import INTERACTIVE
        full = {"editor-judge-full-v1"}
        subtask = {*full, "zoj-judge-subtasks-v1", "editor-zoj-runtime-v1"}
        return {"protocol": "editor-execute-v1", "online_nodes": len(editor_nodes if service == "editor" else online),
                "tool_batch_protocol": "editor-tool-batch-v1", "tool_batch_online_nodes": len(batch_nodes),
                "tool_batch_max_children": 4,
                "tool_batch_max_wire_bytes": self.settings.max_artifact_bytes,
                "tool_batch_max_result_bytes": self.settings.max_result_bytes,
                "catalog_id": CATALOG_ID, "catalog_digest": CATALOG_DIGEST,
                "runtime_profile_ids": sorted({profile for node in online for profile in json.loads(node["runtime_profile_ids"])}),
                "runtime_revision": "editor-agent-" + revision,
                "interactive_protocol": INTERACTIVE,
                "interactive_online_nodes": sum((full | {INTERACTIVE}) <= values for values in node_capabilities),
                "full_suite_online_nodes": sum(full <= values for values in node_capabilities),
                "subtask_online_nodes": sum(subtask <= values for values in node_capabilities),
                "reference_output_online_nodes": sum("editor-reference-output-v1" in values for values in node_capabilities),
                "reference_batch_protocol": "editor-reference-batch-v1",
                "reference_batch_online_nodes": sum(node["slots"] == 1 and {"editor-reference-output-v1", "editor-reference-batch-v1", "editor-judge-full-v1"} <= values for node, values in zip(online, node_capabilities)),
                "reference_batch_max_children": 4,
                "job_kinds": ["prepare", "verify", "validator-tests", "checker-tests", "stress", "package", "render"]}

    def queue_status(self, service):
        now = time.time()
        with self.connect() as db:
            db.execute("BEGIN")
            pauses = {row["service"]: bool(row["paused"]) for row in db.execute("SELECT service,paused FROM queues")}
            waiting = dict(db.execute("""SELECT service,COUNT(*) FROM jobs WHERE status='waiting'
                AND kind NOT IN ('judge-checker-build-v1','judge-disk-bundle-v1') GROUP BY service"""))
            active_by_node = {}
            active_counts = {}
            for row in db.execute(f"""
                SELECT node_id,service,COUNT(*) AS count FROM jobs
                WHERE status IN {ACTIVE_SQL} AND node_id IS NOT NULL AND lease_until>? GROUP BY node_id,service
            """, (now,)):
                active_by_node.setdefault(row["node_id"], {})[row["service"]] = row["count"]
                active_counts[row["service"]] = active_counts.get(row["service"], 0) + row["count"]
            active = active_counts.get(service, 0)
            pool = []
            eligible_slots = free_slots = 0
            for node in db.execute("SELECT * FROM nodes WHERE enabled=1"):
                assigned = self.node_services(node)
                if not self.online(node, now) or service not in assigned or not self.catalog_ready(node):
                    continue
                busy = active_by_node.get(node["id"], {})
                slots = node["slots"]
                physical_free = max(0, min(node["free_slots"], slots - sum(busy.values())))
                available = physical_free
                reserved = self.reserved_slots(node, assigned)
                if service != "contest":
                    slots -= reserved
                    available = min(available, slots - busy.get("editor", 0) - busy.get("problems", 0))
                available = max(0, available)
                eligible_slots += slots
                free_slots += available
                pool.append({
                    "id": node["id"], "assigned": assigned, "busy": busy, "slots": slots, "reserved": reserved,
                    "protected": physical_free - available, "capabilities": set(json.loads(node["capabilities"])),
                })

            busy_other, waiting_other, immediate_other, shared_nodes = self.queue_competition(
                db, pool, service, pauses, active_counts,
            )
            competing_work = bool(busy_other or waiting_other)
            shared_delay_seconds = self.shared_queue_delay(db, shared_nodes, now, busy_other, waiting_other)

            samples = self.recent_queue_durations(db, service, [node["id"] for node in pool], now)
            positions = {}
            for position, job in enumerate(db.execute("""
                SELECT id,capabilities FROM jobs WHERE service=? AND status='waiting'
                AND kind NOT IN ('judge-checker-build-v1','judge-disk-bundle-v1')
                ORDER BY CASE queue WHEN 'normal' THEN 0 ELSE 1 END,created_at,core_id LIMIT 256
            """, (service,))):
                required = set(json.loads(job["capabilities"]))
                # Estimates use a common slot pool. Omit jobs with a narrower pool.
                if pool and all(required <= node["capabilities"] for node in pool):
                    positions[job["id"]] = position

        headroom = max(0, self.limit(service) - active)
        return {
            "waiting_count": waiting.get(service, 0), "active_count": active, "online_nodes": len(pool),
            "eligible_slots": min(eligible_slots, self.limit(service)),
            "free_slots": min(free_slots, headroom),
            "uncontested_free_slots": min(max(0, free_slots - immediate_other), headroom),
            "paused": pauses[service], "competing_work": competing_work,
            "typical_job_seconds": median(samples) if len(samples) >= 5 else None,
            "shared_delay_seconds": shared_delay_seconds,
            "waiting_positions": positions,
        }

    def queue_competition(self, db, pool, service, pauses, active_counts):
        busy_other = {}
        shared_nodes = {}
        for node in pool:
            for other, count in node["busy"].items():
                if other != service:
                    if other == "contest":
                        count = max(0, count - node["reserved"])
                    if count:
                        busy_other[other] = busy_other.get(other, 0) + count
                        shared_nodes.setdefault(other, set()).add(node["id"])

        # Background queues cannot get ahead of Contest on an available slot.
        if service == "contest" or not pool:
            return busy_other, {}, 0, {key: (nodes, busy_other[key]) for key, nodes in shared_nodes.items()}
        waiting_other = {}
        protected = {}
        slots = {}
        for row in db.execute("""
            SELECT service,capabilities,COUNT(*) AS count FROM jobs
            WHERE status='waiting' AND service<>? AND kind NOT IN ('judge-checker-build-v1','judge-disk-bundle-v1')
            GROUP BY service,capabilities
        """, (service,)):
            other = row["service"]
            if pauses[other]:
                continue
            required = set(json.loads(row["capabilities"]))
            matching = [node for node in pool if other in node["assigned"] and required <= node["capabilities"]]
            if matching:
                waiting_other[other] = waiting_other.get(other, 0) + row["count"]
                shared_nodes.setdefault(other, set()).update(node["id"] for node in matching)
                matching_capacity = sum(node["slots"] for node in matching)
                slots[other] = min(matching_capacity, slots.get(other, matching_capacity))
                if other == "contest":
                    rooms = min(node["protected"] for node in matching)
                    protected[other] = min(rooms, protected.get(other, rooms))
        immediate = 0
        shared_waiting = {}
        for other, count in waiting_other.items():
            reserved = protected.get(other, 0)
            shared_waiting[other] = max(0, count - reserved)
            immediate += max(0, min(count, self.limit(other) - active_counts.get(other, 0)) - reserved)
        return busy_other, {other: count for other, count in shared_waiting.items() if count}, immediate, {
            key: (nodes, slots.get(key, busy_other.get(key, 0))) for key, nodes in shared_nodes.items()
        }

    def shared_queue_delay(self, db, shared_nodes, now, busy, waiting):
        delay = 0.0
        for other in busy.keys() | waiting.keys():
            nodes, slots = shared_nodes[other]
            durations = sorted(self.recent_queue_durations(db, other, nodes, now))
            if len(durations) < 5:
                return None
            typical = durations[ceil(len(durations) * .75) - 1]
            parallel = min(self.limit(other), slots)
            delay += typical * ceil((busy.get(other, 0) + waiting.get(other, 0)) / max(1, parallel))
        return delay

    def recent_queue_durations(self, db, service, node_ids, now):
        if not node_ids:
            return []
        placeholders = ",".join("?" for _ in node_ids)
        return [row[0] for row in db.execute(f"""
            SELECT finished_at-assigned_at FROM jobs WHERE service=? AND status='completed'
            AND kind NOT IN ('judge-checker-build-v1','judge-disk-bundle-v1')
            AND finished_at>=? AND assigned_at IS NOT NULL AND finished_at>assigned_at
            AND node_id IN ({placeholders}) ORDER BY finished_at DESC LIMIT 100
        """, (service, now - 1800, *node_ids))]
    def stats(self):
        now = time.time()
        with self.connect() as db:
            db.execute("BEGIN")
            services = {
                item: {"waiting": 0, "active": 0, "completed": 0, "failed": 0, "cancelled": 0,
                       "paused": False, "active_limit": self.limit(item)} for item in SERVICES
            }
            for row in db.execute("SELECT service,status,COUNT(*) AS n FROM jobs GROUP BY service,status"):
                key = "active" if row["status"] in ACTIVE else row["status"]
                services[row["service"]][key] += row["n"]
            for row in db.execute("SELECT service,paused FROM queues"):
                services[row["service"]]["paused"] = bool(row["paused"])
            # Keep the historical totals. Only split current work by type,
            # without scanning the contents of completed jobs or case files.
            for service, artifacts, results in db.execute("SELECT service,artifacts,results FROM judge_usage"):
                bundles = self.prepared.usage(db, service)
                services[service]["storage"] = {
                    "artifact_bytes": max(0, artifacts - bundles), "bundle_bytes": bundles,
                    "result_bytes": results,
                    "prepared_enabled": self.settings.prepared_artifacts_enabled,
                }
            categories = {"judge": "judge", CHECKER_PROTOCOL: "checker", BUNDLE_PROTOCOL: "prefetch"}
            for summary in services.values():
                summary["workload"] = {kind: {"waiting": 0, "active": 0}
                                       for kind in ("judge", "tools", "checker", "prefetch")}
            for service, status, kind, count in db.execute(f"""
                SELECT service,status,kind,COUNT(*) FROM jobs
                WHERE status='waiting' OR status IN {ACTIVE_SQL}
                GROUP BY service,status,kind
            """):
                bucket = categories.get(kind, "tools")
                phase = "waiting" if status == "waiting" else "active"
                services[service]["workload"][bucket][phase] += count
            for service in SERVICES:
                summary = services[service]
                summary["core_checker_slots"] = self.settings.core_checker_slots
                pending, building = db.execute("""SELECT COUNT(*) FILTER(WHERE state='pending'),
                    COUNT(*) FILTER(WHERE state='building') FROM prepared_bundles
                    WHERE service=? AND state IN ('pending','building')""", (service,)).fetchone()
                summary["bundle_preparation"] = {"active":building,"waiting":pending}
                recent = db.execute(f"""
                    SELECT {ADMIN_JOB_COLUMNS}
                    FROM {ADMIN_TABLES} WHERE service=? ORDER BY created_at DESC LIMIT 20
                """, (service,))
                active = db.execute(f"""
                    SELECT {ADMIN_JOB_COLUMNS} FROM {ADMIN_TABLES}
                    WHERE service=? AND (status IN {ACTIVE_SQL} OR status='waiting')
                    ORDER BY (status='waiting'), created_at DESC, core_id DESC LIMIT 20
                """, (service,))
                services[service]["recent_jobs"] = [admin_job(row) for row in recent]
                services[service]["active_jobs"] = [admin_job(row) for row in active]
            attach_admin_references(db, services)
            nodes = []
            for row in db.execute(f"""
                SELECT nodes.*, (SELECT COUNT(*) FROM jobs WHERE node_id=nodes.id AND status IN {ACTIVE_SQL}
                  AND lease_until > ?) AS active FROM nodes ORDER BY name
            """, (now,)):
                nodes.append({"id": row["id"], "name": row["name"], "online": self.online(row, now),
                              "enabled": bool(row["enabled"]),
                              "total_slots": row["slots"], "free_slots": min(row["free_slots"], max(0, row["slots"] - row["active"])),
                              "active": row["active"], "version": row["version"], "revision": row["revision"],
                              "capabilities": json.loads(row["capabilities"]), "last_seen_at": row["last_seen_at"],
                              "services": self.node_services(row)})
        return {"services": services, "nodes": nodes}

    def action_targets(self, search, limit, service, *, include_nodes, include_jobs):
        query = search.strip().lower()
        nodes, jobs = [], []
        with self.connect() as db:
            db.execute("BEGIN")
            if include_nodes:
                rows = db.execute("""
                    SELECT id,name,enabled FROM nodes WHERE instr(lower(name), ?) > 0 OR instr(lower(id), ?) > 0
                    ORDER BY name LIMIT ?
                """, (query, query, limit))
                nodes = [{"id": row["id"], "name": row["name"], "enabled": bool(row["enabled"])} for row in rows]
            if include_jobs:
                rows = db.execute(f"""
                    SELECT id,service,status,created_at FROM jobs
                    WHERE (status='waiting' OR status IN {ACTIVE_SQL}) AND (? IS NULL OR service = ?)
                      AND (instr(lower(id), ?) > 0 OR instr(service, ?) > 0)
                    ORDER BY created_at DESC, core_id DESC LIMIT ?
                """, (service, service, query, query, limit))
                jobs = [dict(row) for row in rows]
        return {"nodes": nodes, "jobs": jobs}

    def maintenance(self):
        now = time.time()
        if time.monotonic() >= self._audit_due:
            storage.reconcile(self)
            self._audit_due = time.monotonic() + 3600
        with self.connect(write=True) as db:
            self.recover(db, now)
            self.prepared.expire(db,now)
            db.execute("""DELETE FROM judge_restores WHERE finished_at<? AND NOT EXISTS
                (SELECT 1 FROM jobs j WHERE j.service=judge_restores.service AND j.id=judge_restores.job_id)""",
                       (now - 3600,))
            # A configured archive owns retirement. Never fall back to destructive
            # expiry on loss of the socket, credentials or deployment settings.
            guarded = self.settings.archive_socket or db.execute(
                "SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='judge_archive_required'"
            ).fetchone()
            jobs = [] if guarded else db.execute("""
                SELECT core_id,result_file FROM jobs WHERE finished_at < ? LIMIT 500
            """, (now - self.settings.terminal_retention_seconds,)).fetchall()
            db.executemany("DELETE FROM jobs WHERE core_id=?", [(row["core_id"],) for row in jobs])
            db.executemany("INSERT OR IGNORE INTO retired_artifacts VALUES('results',?)",
                           [(row["result_file"],) for row in jobs if row["result_file"]])
            artifacts = db.execute("""
                SELECT service,hash FROM artifacts INDEXED BY judge_expiry WHERE updated_at < ? AND NOT EXISTS (
                   SELECT 1 FROM job_artifacts WHERE service=artifacts.service AND hash=artifacts.hash
                )
            """+self.prepared.retain_sql()+" LIMIT 500", (now - self.settings.artifact_retention_seconds,)).fetchall()
            db.executemany("DELETE FROM artifacts WHERE service=? AND hash=?", artifacts)
            if len(artifacts) < 500:
                artifacts.extend(packed.compact(self, db, now, 500 - len(artifacts)))
        more = storage.retire(self)
        for path in (self.settings.artifact_dir / "incoming").iterdir():
            try:
                if path.stat().st_mtime < now - self.settings.artifact_retention_seconds:
                    path.unlink(missing_ok=True)
            except OSError:
                # The next scan will retry this path, even after a restart.
                continue
        return more or len(jobs) == 500 or len(artifacts) >= 500

"""Move immutable judge logs to a private PostgreSQL database after hot retention.

PostgreSQL commits first. A tiny SQLite index replaces the live job atomically
with retirement of its result file. Retries verify the existing copy, never
overwrite it. No PostgreSQL call is made under the SQLite writer lock.
"""
import hashlib
import io
import json
import logging
import re
import time
import zlib
from contextlib import contextmanager

import psycopg

from . import history, progress_history

LOGGER = logging.getLogger(__name__)
BATCH = 64
CHUNK = 1024**2
SCHEMA = """
CREATE TABLE IF NOT EXISTS judge_archive_index (
    seq INTEGER PRIMARY KEY, core_id TEXT NOT NULL UNIQUE, service TEXT NOT NULL,
    id TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL, node_id TEXT
);
CREATE INDEX IF NOT EXISTS archived_service ON judge_archive_index(service,kind,seq);
CREATE INDEX IF NOT EXISTS archived_operation ON judge_archive_index(id);
CREATE TABLE IF NOT EXISTS judge_archive_retry (
    core_id TEXT PRIMARY KEY REFERENCES jobs(core_id) ON DELETE CASCADE,
    retry_after REAL NOT NULL
);
CREATE VIEW IF NOT EXISTS judge_log_catalog AS
    SELECT rowid AS seq,core_id,service,id,kind,status,node_id FROM jobs
    UNION ALL SELECT seq,core_id,service,id,kind,status,node_id FROM judge_archive_index;
-- SQLite may recycle a rowid when the queue drains or finishes out of order.
CREATE TRIGGER IF NOT EXISTS judge_history_sequence AFTER INSERT ON jobs
WHEN NEW.rowid <= (SELECT max(seq) FROM judge_archive_index)
BEGIN
    UPDATE jobs SET rowid=(SELECT max(seq)+1 FROM judge_archive_index) WHERE core_id=NEW.core_id;
END;
"""
GUARD = """
CREATE TRIGGER IF NOT EXISTS judge_archive_required BEFORE DELETE ON jobs
WHEN NOT EXISTS (SELECT 1 FROM judge_archive_index WHERE core_id=OLD.core_id)
BEGIN
    SELECT RAISE(ABORT, 'judge archive required before retirement');
END;
"""


def connect(settings):
    if not settings.archive_socket:
        raise OSError("archive socket not configured")
    return psycopg.connect(
        host=str(settings.archive_socket), dbname="judge_logs", user="judge_writer",
        connect_timeout=3, options="-c statement_timeout=15000 -c lock_timeout=3000 -c synchronous_commit=on",
    )


@contextmanager
def reader(store):
    from .store import JudgeError

    try:
        with connect(store.settings) as pg:
            yield pg
    except (OSError, psycopg.Error, ValueError, zlib.error) as exc:
        LOGGER.warning("Judge archive read deferred (%s)", type(exc).__name__)
        raise JudgeError(503, "judge_archive_unavailable") from None


def page(store, keys, detail):
    """Ordinary log readers never fetch private evidence or raw results."""
    from .store import JudgeError

    with reader(store) as pg:
        rows = pg.execute(
            "SELECT core_id,summary,CASE WHEN %s THEN detail END FROM judge_logs WHERE core_id=ANY(%s)",
            (detail, list(keys.values())),
        )
        items = {}
        for uid, summary, extra in rows:
            item = json.loads(summary)
            if extra:
                item.update(json.loads(zlib.decompress(extra)))
            items[uid] = item
        if len(items) != len(keys):
            raise JudgeError(503, "judge_archive_incomplete")
        return {seq: items[uid] for seq, uid in keys.items()}


def contest_timeline(store, reference):
    with reader(store) as pg:
        row = pg.execute("""
            SELECT timeline FROM judge_logs WHERE reference=%s AND service='contest' AND kind='judge'
            ORDER BY created_at DESC LIMIT 1
        """, (reference,)).fetchone()
        return json.loads(row[0]) if row and row[0] else None


def inspection_data(store, uid):
    """Only called behind the private inspection permission check."""
    from .store import JudgeError

    with reader(store) as pg:
        row = pg.execute("""
            SELECT summary,private_data,result_size FROM judge_logs
            WHERE core_id=%s AND service IN ('contest','problems') AND kind='judge'
        """, (uid,)).fetchone()
        if not row:
            raise JudgeError(404, "submission_log_unavailable")
        summary = json.loads(row[0])
        private = json.loads(zlib.decompress(row[1]))
        result = {}
        # Preserve the same read bound as the live diagnostic endpoint.
        if 0 < row[2] <= 32 * CHUNK:
            chunks = pg.execute("""
                SELECT payload FROM judge_result_chunks WHERE core_id=%s ORDER BY ordinal
            """, (uid,), binary=True)
            data = b"".join(zlib.decompress(chunk) for (chunk,) in chunks)
            if len(data) != row[2]:
                raise JudgeError(503, "judge_archive_incomplete")
            result = json.loads(data).get("result") or {}
        return {**summary, "source_job_id": summary.get("source_job_id")}, private["inspection"], result


def _capacity(settings, pg):
    # The PostgreSQL container publishes free blocks on its HDD via the
    # socket volume. A stale/missing probe must never authorize deletion.
    probe = settings.archive_socket / "free-kib"
    if abs(time.time() - probe.stat().st_mtime) > 60:
        raise OSError("archive disk probe stale")
    free = int(probe.read_text()) * 1024
    used, = pg.execute("SELECT pg_database_size(current_database())").fetchone()
    return min(settings.archive_limit_bytes - used, free - settings.archive_reserve_bytes)


def _json(value):
    return json.dumps(value, ensure_ascii=True, sort_keys=True, separators=(",", ":"))


def _snapshot(store, row):
    uid = row["core_id"]
    item, = history.history(store, job_id=uid)["items"]
    extra = {k: item.pop(k) for k in ("cases", "performance", "progress_points") if k in item}
    timeline = None
    if item["service"] == "contest" and item["kind"] == "judge" and item.get("source_job_id"):
        with store.connect() as db:
            timeline = progress_history.contest_timeline(db, item["source_job_id"], uid=uid)
    private = {
        "inspection": json.loads(zlib.decompress(row["payload"])) if row["payload"] else {},
        "execution_revision": row["execution_revision"], "error": row["error"],
    }
    return (
        uid, item["created_at"], item["finished_at"], item["service"], item["kind"], item["status"],
        item.get("source_job_id"), _json(item), zlib.compress(_json(extra).encode()),
        _json(timeline) if timeline else None, zlib.compress(_json(private).encode()),
    )


def _result(store, row):
    name = row["result_file"]
    if name:
        if not re.fullmatch(r"[0-9a-f]{32}-[0-9a-f]{64}\.json", name) or name != (
            row["core_id"] + "-" + row["result_fingerprint"] + ".json"
        ):
            raise ValueError("invalid detached result")
        return (store.settings.artifact_dir / "results" / name).open("rb"), row["result_size"]
    raw = ('{"result":' + row["result"] + '}').encode() if row["result"] else b""
    return io.BytesIO(raw), len(raw)


def _copy(pg, store, row):
    uid = row["core_id"]
    fields = _snapshot(store, row)
    source, size = _result(store, row)
    with source:
        record = (*fields, size)
        pg.execute("""
            INSERT INTO judge_logs (core_id, created_at, finished_at, service, kind, status, reference,
                                    summary, detail, timeline, private_data, result_size)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT (core_id) DO NOTHING
        """, record)
        stored = pg.execute("""
            SELECT core_id,created_at,finished_at,service,kind,status,reference,
                   summary,detail,timeline,private_data,result_size FROM judge_logs WHERE core_id=%s
        """, (uid,), binary=True).fetchone()
        if stored != record:
            raise ValueError("archive metadata mismatch")
        digest, count, expected = hashlib.sha256(), 0, []
        while chunk := source.read(CHUNK):
            digest.update(chunk)
            count += len(chunk)
            payload = zlib.compress(chunk, 3)
            pg.execute("""
                INSERT INTO judge_result_chunks VALUES (%s,%s,%s)
                ON CONFLICT (core_id,ordinal) DO NOTHING
            """, (uid, len(expected), payload))
            expected.append((len(expected), hashlib.sha256(payload).digest()))
        if count != size or (row["result_file"] and digest.hexdigest() != row["result_fingerprint"]):
            raise ValueError("source result mismatch")
        actual = pg.execute("""
            SELECT ordinal,sha256(payload) FROM judge_result_chunks WHERE core_id=%s ORDER BY ordinal
        """, (uid,), binary=True).fetchall()
        if actual != expected:
            raise ValueError("archive result mismatch")


def _publish(store, rows):
    with store.connect(write=True) as db:
        for row in rows:
            db.execute("""
                INSERT INTO judge_archive_index (seq,core_id,service,id,kind,status,node_id)
                VALUES (?,?,?,?,?,?,?)
            """, tuple(row[k] for k in ("seq", "core_id", "service", "id", "kind", "status", "node_id")))
            changed = db.execute("""
                DELETE FROM jobs WHERE core_id=? AND rowid=? AND finished_at=? AND updated_at=?
                AND status=? AND result_fingerprint IS ?
            """, tuple(row[k] for k in ("core_id", "seq", "finished_at", "updated_at", "status", "result_fingerprint")))
            if changed.rowcount != 1:
                raise ValueError("source changed during archive")
            if row["result_file"]:
                db.execute("INSERT OR IGNORE INTO retired_artifacts VALUES('results',?)", (row["result_file"],))


def migrate(store):
    """A bounded batch, retriable even after loss of the PG commit acknowledgement."""
    before = time.time() - store.settings.terminal_retention_seconds
    with store.connect() as db:
        ids = db.execute("""
            SELECT core_id FROM jobs WHERE finished_at < ? AND status IN ('completed','failed','cancelled')
              AND NOT EXISTS (SELECT 1 FROM judge_archive_retry r WHERE r.core_id=jobs.core_id AND retry_after>?)
            ORDER BY finished_at LIMIT ?
        """, (before, time.time(), BATCH)).fetchall()
    if not ids:
        return False
    pending = []
    with connect(store.settings) as pg:
        available = _capacity(store.settings, pg)
        budget = 16 * CHUNK
        for (uid,) in ids:
            with store.connect() as db:
                row = db.execute("""
                    SELECT j.rowid AS seq, j.core_id, j.service, j.id, j.kind, j.status, j.node_id, j.updated_at,
                        j.finished_at,j.execution_revision,j.error,j.result,j.result_file,j.result_size,
                        j.result_fingerprint,i.payload FROM jobs j LEFT JOIN judge_inspection i USING(core_id)
                    WHERE j.core_id=? AND j.finished_at < ?
                """, (uid, before)).fetchone()
            if row is None:
                continue
            estimate = row["result_size"] + len(row["result"] or "") + len(row["payload"] or b"") + 16384
            if available < estimate:
                if pending:
                    break
                LOGGER.error("Judge archive capacity low, keeping expired jobs on SSD")
                return False
            try:
                # One missing or damaged file must not block the whole queue.
                with pg.transaction():
                    _copy(pg, store, row)
            except (ValueError, OSError, zlib.error) as exc:
                with store.connect(write=True) as db:
                    db.execute("""INSERT OR REPLACE INTO judge_archive_retry
                                  SELECT core_id,? FROM jobs WHERE core_id=?""", (time.time() + 900, uid))
                LOGGER.error("Judge archive deferred for %s (%s), original retained", uid, type(exc).__name__)
                continue
            pending.append(row)
            budget -= estimate
            available -= estimate
            if budget <= 0:
                break
        if _capacity(store.settings, pg) <= 0:
            raise OSError("archive capacity exhausted")
    # Only a successful durable commit can reach this point.
    _publish(store, pending)
    return len(ids) == BATCH or len(pending) < len(ids)

"""Transactional quota accounting and crash-recoverable file retirement."""
from functools import lru_cache
import hashlib
import logging
import os

from zoj_judge_formats.prepared import HASH

SCHEMA = """
CREATE INDEX IF NOT EXISTS judge_expiry ON artifacts(updated_at,service,hash);
CREATE TABLE IF NOT EXISTS judge_usage (
    service TEXT PRIMARY KEY, artifacts INTEGER NOT NULL, results INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS retired_artifacts (
    service TEXT NOT NULL, hash TEXT NOT NULL, PRIMARY KEY(service,hash)
);
CREATE TRIGGER IF NOT EXISTS judge_file_insert AFTER INSERT ON artifacts BEGIN
    UPDATE judge_usage SET artifacts=artifacts+NEW.size WHERE service=NEW.service;
    DELETE FROM retired_artifacts WHERE service=NEW.service AND hash=NEW.hash;
END;
CREATE TRIGGER IF NOT EXISTS judge_file_resize AFTER UPDATE OF size ON artifacts BEGIN
    UPDATE judge_usage SET artifacts=artifacts+NEW.size-OLD.size WHERE service=NEW.service;
END;
CREATE TRIGGER IF NOT EXISTS judge_file_delete AFTER DELETE ON artifacts BEGIN
    UPDATE judge_usage SET artifacts=artifacts-OLD.size WHERE service=OLD.service;
    INSERT OR IGNORE INTO retired_artifacts(service,hash) VALUES(OLD.service,OLD.hash);
END;
CREATE TRIGGER IF NOT EXISTS judge_result_insert AFTER INSERT ON jobs WHEN NEW.result_size>0 BEGIN
    UPDATE judge_usage SET results=results+NEW.result_size WHERE service=NEW.service;
END;
CREATE TRIGGER IF NOT EXISTS judge_result_resize AFTER UPDATE OF result_size ON jobs
WHEN NEW.result_size!=OLD.result_size BEGIN
    UPDATE judge_usage SET results=results+NEW.result_size-OLD.result_size WHERE service=NEW.service;
END;
CREATE TRIGGER IF NOT EXISTS judge_result_delete AFTER DELETE ON jobs WHEN OLD.result_size>0 BEGIN
    UPDATE judge_usage SET results=results-OLD.result_size WHERE service=OLD.service;
END;
"""

TOTALS = """SELECT service,
    (SELECT COALESCE(SUM(size),0) FROM artifacts a WHERE a.service=q.service),
    (SELECT COALESCE(SUM(result_size),0) FROM jobs j WHERE j.service=q.service)
    FROM queues q"""


def reconcile(store, *, initialize=False):
    # Normal audit uses a single WAL read snapshot. Never write old totals
    # after an intervening upload. Recompute under lock only on drift.
    if not initialize:
        with store.connect() as db:
            if db.execute(TOTALS + " EXCEPT SELECT * FROM judge_usage").fetchone() is None:
                return False
    with store.connect(write=True) as db:
        db.execute("INSERT OR REPLACE INTO judge_usage " + TOTALS)
    return True


def retire(store, limit=500):
    # Deleting before commit loses files on rollback. Unlinking without the
    # writer fence after commit races a PUT for the same content.
    with store.connect(write=True) as db:
        rows = db.execute("SELECT service,hash FROM retired_artifacts ORDER BY rowid LIMIT ?", (limit,)).fetchall()
        failed = 0
        for service, checksum in rows:
            if not db.execute("SELECT 1 FROM artifacts WHERE service=? AND hash=?", (service, checksum)).fetchone():
                try:
                    store.artifact_path(service, checksum).unlink(missing_ok=True)
                except OSError:
                    # Rotate failed deletions to the end of the durable queue.
                    # A new PUT cancels a pending deletion in judge_file_insert.
                    db.execute("DELETE FROM retired_artifacts WHERE service=? AND hash=?", (service, checksum))
                    db.execute("INSERT INTO retired_artifacts VALUES(?,?)", (service, checksum))
                    failed += 1
                    continue
            db.execute("DELETE FROM retired_artifacts WHERE service=? AND hash=?", (service, checksum))
    if failed:
        logging.getLogger(__name__).warning("Deferred %d failed cache deletions", failed)
    return len(rows) == limit and failed < limit


def headroom(path):
    fs = os.statvfs(path)
    return fs.f_bavail * fs.f_frsize >= 2 * 1024**3 and (not fs.f_files or fs.f_favail >= 4096)


def stored(store, service, checksum, size):
    if not checksum or not HASH.fullmatch(checksum):
        return False
    try:
        return store.artifact_path(service, checksum).stat().st_size == size
    except OSError:
        return False


def verified(store, service, checksum, size):
    """A cache hit can skip hashing only while file identity stays unchanged."""
    if not stored(store, service, checksum, size):
        return False
    path = store.artifact_path(service, checksum)
    try:
        info = path.stat()
        return _digest(path, info.st_ino, info.st_size, info.st_mtime_ns, info.st_ctime_ns) == checksum
    except OSError:
        return False


@lru_cache(maxsize=4096)
def _digest(path, inode, size, mtime, ctime):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()

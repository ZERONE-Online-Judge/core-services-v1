"""Transactional quota accounting and crash-recoverable file retirement."""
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
        rows = db.execute("SELECT service,hash FROM retired_artifacts LIMIT ?", (limit,)).fetchall()
        for service, checksum in rows:
            if not db.execute("SELECT 1 FROM artifacts WHERE service=? AND hash=?", (service, checksum)).fetchone():
                store.artifact_path(service, checksum).unlink(missing_ok=True)
            db.execute("DELETE FROM retired_artifacts WHERE service=? AND hash=?", (service, checksum))
    return len(rows) == limit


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

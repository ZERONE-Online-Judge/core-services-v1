"""Resolve individual artifacts directly from verified service-local SSD bundles."""
from contextlib import contextmanager
import json
from pathlib import Path
import zipfile

from . import storage

SCHEMA = """
CREATE TABLE IF NOT EXISTS bundle_members (
    service TEXT NOT NULL, hash TEXT NOT NULL, archive TEXT NOT NULL, size INTEGER NOT NULL,
    PRIMARY KEY(service,hash,archive)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS bundle_members_archive ON bundle_members(service,archive);
CREATE TABLE IF NOT EXISTS bundle_staging (
    service TEXT NOT NULL, hash TEXT NOT NULL,
    PRIMARY KEY(service,hash),
    FOREIGN KEY(service,hash) REFERENCES artifacts(service,hash) ON DELETE CASCADE
) WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS bundle_stage_member AFTER INSERT ON bundle_members
WHEN EXISTS(SELECT 1 FROM artifacts a WHERE a.service=NEW.service AND a.hash=NEW.hash) BEGIN
    INSERT OR IGNORE INTO bundle_staging VALUES(NEW.service,NEW.hash);
END;
CREATE TRIGGER IF NOT EXISTS bundle_stage_upload AFTER INSERT ON artifacts
WHEN EXISTS(SELECT 1 FROM bundle_members m WHERE m.service=NEW.service AND m.hash=NEW.hash) BEGIN
    INSERT OR IGNORE INTO bundle_staging VALUES(NEW.service,NEW.hash);
END;
CREATE TABLE IF NOT EXISTS packed_job_files (
    core_id TEXT NOT NULL REFERENCES jobs(core_id) ON DELETE CASCADE,
    service TEXT NOT NULL, hash TEXT NOT NULL, archive TEXT NOT NULL,
    PRIMARY KEY(core_id,hash),
    FOREIGN KEY(service,archive) REFERENCES artifacts(service,hash)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS packed_job_archive ON packed_job_files(service,archive,hash);
CREATE TRIGGER IF NOT EXISTS packed_job_release AFTER UPDATE OF status ON jobs
WHEN NEW.status IN ('completed','cancelled','failed') BEGIN
    DELETE FROM packed_job_files WHERE core_id=NEW.core_id;
END;
"""
BUILD_SCHEMA = """
CREATE TABLE IF NOT EXISTS bundle_build_files (
    service TEXT NOT NULL, key TEXT NOT NULL, backing TEXT NOT NULL,
    PRIMARY KEY(service,key,backing),
    FOREIGN KEY(service,key) REFERENCES prepared_bundles(service,key) ON DELETE CASCADE
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS bundle_build_backing ON bundle_build_files(service,backing);
CREATE TRIGGER IF NOT EXISTS release_build_files AFTER UPDATE OF state ON prepared_bundles
WHEN NEW.state NOT IN ('pending','building') BEGIN
    DELETE FROM bundle_build_files WHERE service=NEW.service AND key=NEW.key;
END;
"""
# Keep newly uploaded files briefly while related jobs are being registered.
STAGING_SECONDS = 600


def index(db, service, archive, sizes):
    db.executemany("INSERT OR IGNORE INTO bundle_members VALUES(?,?,?,?)",
                   ((service, h, archive, size) for h, size in sizes.items() if h != archive))


def locate(store, db, service, hashes):
    """Return {digest: (size, archive or None)}. Never trust a missing backing file."""
    if not hashes:
        return {}
    result = {}
    archives = {}
    for h, size in db.execute("""SELECT hash,size FROM artifacts WHERE service=?
            AND hash IN (SELECT value FROM json_each(?))""", (service, json.dumps(list(hashes)))):
        if storage.stored(store, service, h, size):
            result[h] = (size, None)
    missing = set(hashes) - result.keys()
    if missing:
        # One probe per missing hash, including common blobs shared by thousands of problems.
        for h, size, archive, length in db.execute("""
            SELECT m.hash,m.size,m.archive,a.size FROM json_each(?) h
            CROSS JOIN bundle_members m ON m.service=? AND m.hash=h.value AND m.archive=(
                SELECT x.archive FROM bundle_members x JOIN artifacts a2
                    ON a2.service=x.service AND a2.hash=x.archive
                    WHERE x.service=? AND x.hash=h.value AND EXISTS(
                        SELECT 1 FROM prepared_bundles b WHERE b.service=x.service
                          AND b.hash=x.archive AND b.state='ready') LIMIT 1)
            JOIN artifacts a ON a.service=m.service AND a.hash=m.archive""",
            (json.dumps(list(missing)), service, service)):
            if archive not in archives:
                archives[archive] = storage.stored(store, service, archive, length)
            if archives[archive]:
                result[h] = (size, archive)
    return result


def pin(store, db, service, core_id, hashes):
    """Pin only requested members. A ticket for one member cannot fetch its container."""
    from .store import JudgeError
    files = locate(store, db, service, hashes)
    if len(files) != len(set(hashes)):
        raise JudgeError(409, 'artifact_missing')
    db.executemany("INSERT OR IGNORE INTO job_artifacts VALUES(?,?,?)",
                   ((core_id, service, h) for h, (_, archive) in files.items() if not archive))
    db.executemany("INSERT OR IGNORE INTO packed_job_files VALUES(?,?,?,?)",
                   ((core_id, service, h, archive) for h, (_, archive) in files.items() if archive))


def reserve_build(store, db, service, key, hashes):
    """Preparation can outlive the originating job or have no job at all."""
    from .store import JudgeError
    files = locate(store, db, service, hashes)
    if len(files) != len(hashes):
        raise JudgeError(409, 'artifact_missing')
    backing = {archive or h for h, (_, archive) in files.items()}
    db.executemany("INSERT OR IGNORE INTO bundle_build_files VALUES(?,?,?)",
                   ((service, key, h) for h in backing))


@contextmanager
def inputs(store, service, hashes):
    """Open one source ZIP at a time when building from an overlapping test set."""
    with store.connect() as db:
        files = locate(store, db, service, hashes)
    if len(files) != len(hashes):
        raise FileNotFoundError("bundle input missing")
    previous = source = None

    def member(h):
        nonlocal previous, source
        archive = files[h][1]
        if not archive:
            return store.artifact_path(service, h).open("rb")
        if archive != previous:
            if source:
                source.close()
            source = zipfile.ZipFile(store.artifact_path(service, archive))
            previous = archive
        return source.open("blobs/" + h)

    try:
        yield {h: info[0] for h, info in files.items()}, member
    finally:
        if source:
            source.close()


class Member:
    def __init__(self, path: Path, checksum: str):
        self.path, self.checksum = path, checksum

    def chunks(self):
        with zipfile.ZipFile(self.path) as source, source.open("blobs/" + self.checksum) as member:
            while block := member.read(1024**2):
                yield block


def compact(store, db, now, limit):
    """Discard staging copies only if a verified bundle remains available."""
    from . import cold_cache
    online = bool(cold_cache.status(store))
    rows = db.execute("""
        SELECT artifacts.service,artifacts.hash,m.archive,b.size,c.confirmed
        FROM bundle_staging s CROSS JOIN artifacts ON artifacts.service=s.service AND artifacts.hash=s.hash
        CROSS JOIN bundle_members m ON m.service=s.service AND m.hash=s.hash
        LEFT JOIN artifacts b ON b.service=m.service AND b.hash=m.archive
        LEFT JOIN prepared_cold c ON c.service=m.service AND c.hash=m.archive
        WHERE artifacts.updated_at<? AND NOT EXISTS (
            SELECT 1 FROM job_artifacts j WHERE j.service=s.service AND j.hash=s.hash)
    """ + store.prepared.retain_sql() + " LIMIT ?", (now - STAGING_SECONDS, limit)).fetchall()
    valid, discard = {}, set()
    for service, checksum, archive, size, confirmed in rows:
        if (service, archive) not in valid:
            valid[service, archive] = (
                (size is not None and storage.stored(store, service, archive, size))
                or (online and confirmed and cold_cache.archived(store, service, archive))
            )
        if valid[service, archive]:
            discard.add((service, checksum))
    db.executemany("DELETE FROM artifacts WHERE service=? AND hash=?", discard)
    return discard

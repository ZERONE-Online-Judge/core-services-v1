"""Optional HDD copy of immutable bundles, outside the judge request path.

The worker sees a private handoff directory, not the database or credentials.
Only Core creates hard links there. A stalled disk cannot block SSD eviction.
"""
import hashlib
import json
import logging
import os
from pathlib import Path
import re
import shutil
import socket
import socketserver
import tempfile
import threading
import time
import zipfile

from zoj_judge_formats.catalog import CATALOG_DIGEST
from zoj_judge_formats.prepared import BUNDLE_FORMAT
from . import cache_timing, storage

promotion_locks = [threading.Lock() for _ in range(16)]

GIB = 1024**3
CHUNK = 1024**2
NAME = re.compile(r"(contest|problems|editor)-[a-f0-9]{64}")
SCHEMA = """
CREATE TABLE IF NOT EXISTS prepared_cold (
    service TEXT NOT NULL, key TEXT NOT NULL, hash TEXT NOT NULL, size INTEGER NOT NULL,
    confirmed INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(service,key),
    FOREIGN KEY(service,key) REFERENCES prepared_bundles(service,key) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS prepared_cold_hash ON prepared_cold(service,hash);
"""


# Most retired files are individual inputs. A DELETE against a WITHOUT
# ROWID table can scan the full service prefix inside a trigger, even when
# a secondary index exists. Probe by archive and delete by full primary key.
CLEANUP = """
BEGIN IMMEDIATE;
DROP TRIGGER IF EXISTS member_delete_hot;
DROP TRIGGER IF EXISTS member_delete_cold;
CREATE TRIGGER member_delete_hot AFTER DELETE ON artifacts
WHEN EXISTS(SELECT 1 FROM bundle_members INDEXED BY bundle_members_archive
            WHERE service=OLD.service AND archive=OLD.hash)
  AND NOT EXISTS(SELECT 1 FROM prepared_cold WHERE service=OLD.service AND hash=OLD.hash)
BEGIN
    DELETE FROM bundle_members WHERE service=OLD.service AND archive=OLD.hash
      AND hash IN (SELECT hash FROM bundle_members INDEXED BY bundle_members_archive
                   WHERE service=OLD.service AND archive=OLD.hash);
END;
CREATE TRIGGER member_delete_cold AFTER DELETE ON prepared_cold
WHEN NOT EXISTS(SELECT 1 FROM prepared_cold WHERE service=OLD.service AND hash=OLD.hash)
  AND NOT EXISTS(SELECT 1 FROM artifacts WHERE service=OLD.service AND hash=OLD.hash)
BEGIN
    DELETE FROM bundle_members WHERE service=OLD.service AND archive=OLD.hash
      AND hash IN (SELECT hash FROM bundle_members INDEXED BY bundle_members_archive
                   WHERE service=OLD.service AND archive=OLD.hash);
END;
COMMIT;
"""


def pin(store, service, h, until):
    try:
        _pin(store, service, h, until)
    except OSError:
        # SSD protection is authoritative even if the optional bridge fails.
        logging.getLogger(__name__).warning("HDD pin deferred")


def _pin(store, service, h, until):
    """Only Core writes expiration markers. A shared blob uses the latest end time."""
    root = bridge(store)
    if not root.is_dir():
        return
    marker = root / f"{service}-{h}.pin"
    if not marker.exists() or marker.stat().st_mtime < until:
        temporary = marker.with_suffix(".pin-new")
        temporary.touch()
        os.utime(temporary, (until, until))
        temporary.replace(marker)


def bridge(store):
    return store.settings.artifact_dir / "cold-bridge"


def status(store):
    try:
        state = json.loads((bridge(store) / "status").read_text())
        if time.time() - state["at"] <= 120:
            return {"used": int(state["used"]), "limit": int(state["limit"])}
    except (OSError, ValueError, KeyError, TypeError):
        pass
    return None


def archived(store, service, checksum):
    return bool(checksum and (bridge(store) / (service + "-" + checksum + ".ok")).is_file())


def touch(store, service, h):
    """A real SSD hit also renews the HDD copy, without a disk RPC."""
    try:
        os.utime(bridge(store) / f"{service}-{h}.ok", None)
    except OSError:
        pass


def handoff(store):
    """Offer verified immutable bundles to the HDD worker without blocking on disk I/O."""
    root = bridge(store)
    hdd = status(store)
    if not hdd:
        return None
    try:
        return _handoff(store, root, hdd)
    except OSError:
        return None


def _handoff(store, root, hdd):
    pending = {}
    for path in root.glob("*.put"):
        try:
            pending[path] = path.stat().st_size
        except FileNotFoundError:
            continue

    def enqueue(db, service, h, size):
        target = root / f"{service}-{h}.put"
        if size > hdd["limit"]:
            return
        present = archived(store, service, h)
        if not present and target not in pending:
            if len(pending) >= 128 or sum(pending.values()) + size > 8*GIB:
                return
            try:
                os.link(store.artifact_path(service, h), target)
                pending[target] = size
            except OSError:
                return
        db.execute("""INSERT INTO prepared_cold
            SELECT service,key,hash,size,? FROM prepared_bundles
            WHERE service=? AND hash=? AND state='ready'
            ON CONFLICT(service,key) DO UPDATE SET hash=excluded.hash,
                size=excluded.size,confirmed=excluded.confirmed""", (int(present), service, h))

    return enqueue


def maintain(store):
    """Keep warm-only packages on HDD. A used SSD copy survives until pressure."""
    root = bridge(store)
    if not store.settings.prepared_artifacts_enabled or not status(store):
        return
    with store.connect() as db:
        copies = db.execute("""SELECT c.service,c.key,c.hash,c.confirmed,b.state,b.last_used_at,b.proactive,b.protected_until
            FROM prepared_cold c JOIN prepared_bundles b USING(service,key)""").fetchall()
        backlog = db.execute("""SELECT service,hash,size FROM prepared_bundles b
            WHERE state='ready' AND NOT EXISTS(SELECT 1 FROM prepared_cold c
              WHERE c.service=b.service AND c.key=b.key)
            ORDER BY b.updated_at DESC LIMIT 128""").fetchall()
    changes, missing, standby = [], [], []
    now = time.time()
    for service, key, h, confirmed, state, accessed, proactive, until in copies:
        if not archived(store, service, h):
            if not (root / f"{service}-{h}.put").exists() and (confirmed or state != "ready"):
                missing.append((service, key, h))
        else:
            if not confirmed:
                changes.append((service, key, h))
            if state == "ready" and not accessed and not proactive and until <= now and len(standby) < 128:
                standby.append((service, h))
    if not (changes or missing or standby or backlog):
        return
    enqueue = handoff(store) if backlog else None
    with store.connect(write=True) as db:
        if enqueue:
            for service, h, size in backlog:
                enqueue(db, service, h, size)
        db.executemany("UPDATE prepared_cold SET confirmed=1 WHERE service=? AND key=? AND hash=?", changes)
        for service, key, h in missing:
            if not (root / f"{service}-{h}.put").exists() and not archived(store, service, h):
                # Do not immediately refill an HDD victim from a still-hot SSD copy.
                db.execute("""UPDATE prepared_cold SET confirmed=0 WHERE service=? AND key=? AND hash=?""",
                           (service, key, h))
                db.execute("""DELETE FROM prepared_cold WHERE service=? AND key=? AND hash=?
                    AND NOT EXISTS(SELECT 1 FROM prepared_bundles WHERE service=? AND key=? AND state='ready')""",
                    (service, key, h, service, key))
        for service, h in standby:
            if not archived(store, service, h):
                continue
            if not db.execute("SELECT 1 FROM bundle_members WHERE service=? AND archive=? LIMIT 1",
                              (service, h)).fetchone():
                # Legacy bundles must be indexed before removing the SSD copy.
                continue
            # Never evict a working set because an upload or a second key
            # shares its archive. Check again under the same writer lock.
            if not db.execute("""SELECT 1 FROM prepared_bundles WHERE service=? AND hash=? AND state='ready'
                  AND (last_used_at IS NOT NULL OR proactive=1)""", (service, h)).fetchone():
                store.prepared.demote(db, service, h)


def promote(store, service, hashes, *, exact=None, job_id=None):
    """A bridge failure is a cache miss. Service uploads remain available."""
    try:
        _promote(store, service, hashes, exact, job_id)
    except OSError:
        logging.getLogger(__name__).warning("HDD promotion deferred")


def _promote(store, service, hashes, exact, job_id):
    from .store import JudgeError
    if not (hashes or exact) or not status(store):
        return
    wanted = set(hashes)
    with store.connect() as db:
        candidates = [(exact, 1)] if exact else db.execute("""SELECT m.archive,COUNT(*) hits FROM json_each(?) wanted
            CROSS JOIN bundle_members m ON m.service=? AND m.hash=wanted.value
            WHERE EXISTS(SELECT 1 FROM prepared_cold c WHERE c.service=m.service AND c.hash=m.archive)
            GROUP BY m.archive ORDER BY hits DESC LIMIT 8""",
            (json.dumps(list(wanted)), service)).fetchall()
    for h, _ in candidates:
        if not archived(store, service, h):
            continue
        # A lookup with common blobs must not warm an arbitrary number of packages.
        start = time.time()
        with promotion_locks[int(h[:2], 16) % len(promotion_locks)]:
            with store.connect() as db:
                row = db.execute("""SELECT key,size FROM prepared_cold WHERE service=? AND hash=? LIMIT 1""",
                                 (service, h)).fetchone()
                if not row:
                    continue
                sizes = dict(db.execute("SELECT hash,size FROM bundle_members WHERE service=? AND archive=?",
                                        (service, h)))
                active = db.execute("""SELECT 1 FROM prepared_bundles WHERE service=?
                    AND state='ready' AND hash=?""", (service, h)).fetchone()
            if not sizes or (not exact and not wanted.intersection(sizes)):
                continue
            if active and storage.verified(store, service, h, row["size"]):
                cache_timing.record_lookup(store, service, job_id, start, time.time(), "wait", 0)
                return
            manifest = {"files": sorted(sizes), "sizes": sizes,
                        "catalog_digest": CATALOG_DIGEST, "format": BUNDLE_FORMAT}

            def activate(db):
                now = time.time()
                db.execute("""UPDATE prepared_bundles SET state='ready',hash=?,size=?,updated_at=?,last_used_at=?
                    WHERE service=? AND state='evicted' AND key IN (
                      SELECT key FROM prepared_cold WHERE service=? AND hash=?)""",
                    (h, row["size"], now, now, service, service, h))

            with tempfile.NamedTemporaryFile(dir=store.settings.artifact_dir / "incoming",
                                             prefix="prepared-bundle-", delete=False) as tmp:
                path = Path(tmp.name)
            outcome = "failed"
            try:
                if not restore(store, service, row["key"], manifest, path):
                    return
                store.store_artifact(service, h, path, row["size"], bundle=True, activate=activate)
                outcome = "restored"
            except (ValueError, JudgeError):
                return
            finally:
                path.unlink(missing_ok=True)
                cache_timing.record_lookup(store, service, job_id, start, time.time(), outcome,
                                           row["size"] if outcome == "restored" else 0)
            return


def restore(store, service, key, manifest, path):
    """A verified hit is promoted to SSD. Any miss falls back to normal assembly."""
    if not status(store):
        return False
    with store.connect() as db:
        row = db.execute("SELECT hash,size FROM prepared_cold WHERE service=? AND key=?", (service, key)).fetchone()
    if not row or not archived(store, service, row[0]):
        return False
    checksum, remaining = row
    try:
        with socket.socket(socket.AF_UNIX) as sock, path.open("wb") as out:
            deadline = time.monotonic() + 2
            sock.settimeout(.25)
            sock.connect(str(bridge(store) / "read.sock"))
            sock.sendall(f"{service}-{checksum}\n".encode("ascii"))
            digest = hashlib.sha256()
            while remaining:
                if time.monotonic() >= deadline:
                    return False
                block = sock.recv(min(remaining, CHUNK))
                if not block:
                    return False
                digest.update(block)
                out.write(block)
                remaining -= len(block)
        if digest.hexdigest() != checksum:
            # Recopy a damaged archive when the newly built SSD file goes idle.
            (bridge(store) / f"{service}-{checksum}.ok").unlink(missing_ok=True)
            return False
        with zipfile.ZipFile(path) as archive:
            return json.loads(archive.read("manifest.json")) == manifest
    except (OSError, ValueError, KeyError, zipfile.BadZipFile):
        return False


def write_archive(source, dest, admit=lambda: True):
    fd, tmp = tempfile.mkstemp(dir=dest.parent, prefix=".copy-")
    try:
        digest = hashlib.sha256()
        with os.fdopen(fd, "wb") as out, source.open("rb") as inp:
            while data := inp.read(CHUNK):
                out.write(data)
                digest.update(data)
            out.flush()
            os.fsync(out.fileno())
        if digest.hexdigest() != dest.name.split("-")[-1]:
            raise ValueError("invalid bundle digest")
        if not admit():
            return False
        os.replace(tmp, dest)
        return True
    finally:
        Path(tmp).unlink(missing_ok=True)


def sync(root, disk, limit):
    def inventory():
        return {f: f.stat().st_size for f in disk.iterdir() if NAME.fullmatch(f.name)}

    items = inventory()
    # Recover after a crash between rename and confirmation. Recheck bytes
    # on external modifications, even when the file length is unchanged.
    for path in list(items):
        marker = root / (path.name + ".ok")
        try:
            if marker.exists() and path.stat().st_ctime_ns <= marker.stat().st_ctime_ns:
                continue
            with path.open("rb") as source:
                valid = hashlib.file_digest(source, "sha256").hexdigest() == path.name.split("-")[-1]
            if valid:
                marker.touch()
            else:
                marker.unlink(missing_ok=True)
                path.unlink(missing_ok=True)
                del items[path]
        except FileNotFoundError:
            items.pop(path, None)
    used = sum(items.values())

    def last_use(f):
        try:
            return (root / (f.name + ".ok")).stat().st_mtime_ns
        except FileNotFoundError:
            return 0

    def protected(dest):
        try:
            return (root / (dest.name + ".pin")).stat().st_mtime > time.time()
        except FileNotFoundError:
            return False

    def admit(incoming=None, extra=0):
        nonlocal used
        required = used + extra - limit
        if required <= 0:
            return True
        victims = []
        for dest in sorted(items, key=lambda f: (last_use(f), f.name)):
            if dest == incoming or protected(dest):
                continue
            victims.append(dest)
            required -= items[dest]
            if required <= 0:
                break
        if required > 0:
            return False
        for dest in victims:
            if protected(dest):
                return False
            dest.unlink(missing_ok=True)
            (root / (dest.name + ".ok")).unlink(missing_ok=True)
            used -= items.pop(dest)
        return True

    for leftover in disk.glob(".copy-*"):
        leftover.unlink(missing_ok=True)
    admit()
    for source in sorted(root.glob("*.put")):
        if not NAME.fullmatch(source.stem):
            continue
        try:
            size = source.stat().st_size
            dest = disk / source.stem
            if size > limit or shutil.disk_usage(disk).free < size + 2*GIB:
                source.unlink(missing_ok=True)
                continue
            # Never trim for an oversized, corrupt or unadmittable handoff.
            extra = size - items.get(dest, 0)
            if write_archive(source, dest, lambda: admit(dest, extra)):
                (root / (dest.name + ".ok")).touch()
                used += extra
                items[dest] = size
        except ValueError:
            logging.getLogger(__name__).warning("Rejected damaged bundle handoff")
        except OSError as error:
            # Keep the hardlink for the next cycle. Do not stall other writes.
            logging.getLogger(__name__).warning("HDD copy deferred (errno %s)", error.errno)
            continue
        source.unlink(missing_ok=True)
    for marker in root.glob("*.pin"):
        if marker.stat().st_mtime <= time.time():
            marker.unlink(missing_ok=True)
    for marker in root.glob("*.ok"):
        if disk / marker.stem not in items:
            marker.unlink(missing_ok=True)
    stage = root / "status.tmp"
    stage.write_text(json.dumps({"at": time.time(), "used": used, "limit": limit}))
    stage.replace(root / "status")


def reader(root, disk):
    class Handler(socketserver.StreamRequestHandler):
        def handle(self):
            try:
                self.connection.settimeout(2)
                name = self.rfile.readline(100).decode("ascii").strip()
                if NAME.fullmatch(name):
                    with (disk / name).open("rb") as source:
                        self.connection.sendfile(source)
                        os.utime(root / (name + ".ok"), None)
            except (OSError, UnicodeError):
                return

    socket_path = root / "read.sock"
    socket_path.unlink(missing_ok=True)
    return socketserver.UnixStreamServer(str(socket_path), Handler)


def serve(root, disk, limit):
    for path in disk.glob(".copy-*"):
        path.unlink()
    for path in root.glob("*.ok"):
        if not (disk / path.stem).is_file():
            path.unlink()
    with reader(root, disk) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        while True:
            try:
                sync(root, disk, limit)
            except OSError as error:
                print("HDD cache maintenance deferred:", type(error).__name__, error.errno, flush=True)
            for _ in range(10):
                time.sleep(1)
                if next(root.glob("*.put"), None):
                    break


if __name__ == "__main__":
    os.umask(0o077)
    serve(Path("/bridge"), Path("/cold/bundles"), 160 * GIB)

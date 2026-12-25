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

import zstandard as zstd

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
            # The lookup caller waits five seconds. Give only large, actively
            # streaming archives extra time, retaining the stall timeout.
            deadline = time.monotonic() + (4 if remaining >= 128 * CHUNK else 2)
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


def stored_size(store, service, checksum, original):
    try:
        marker = bridge(store) / f"{service}-{checksum}.ok"
        return int(marker.read_text() or original)
    except (OSError, ValueError):
        return None


def _confirm(marker, size, last_used=None):
    # Empty markers identify legacy uncompressed files. Keep the original
    # length in prepared_cold for the wire protocol and SSD accounting.
    stage = marker.with_suffix(".confirm")
    stage.write_text(str(size))
    if last_used is not None:
        os.utime(stage, ns=(last_used, last_used))
    stage.replace(marker)


def _compressed(source):
    magic = source.read(4)
    source.seek(0)
    return magic == zstd.FRAME_HEADER


def _blocks(source):
    if not _compressed(source):
        yield from iter(lambda: source.read(CHUNK), b"")
        return
    # Exactly one checksummed frame. Bound expansion of repetitive inputs
    # even for bundles much larger than the worker memory limit.
    decoder = zstd.ZstdDecompressor(max_window_size=8 * CHUNK).decompressobj()
    while block := source.read(1024):
        yield decoder.decompress(block)
        if decoder.eof:
            if decoder.unused_data or source.read(1):
                raise ValueError("trailing data")
            return
    raise ValueError("truncated frame")


def _verify(path, expected):
    digest = hashlib.sha256()
    with path.open("rb") as source:
        compressed = _compressed(source)
        for block in _blocks(source):
            digest.update(block)
    if digest.hexdigest() != expected:
        raise ValueError("invalid bundle digest")
    return compressed


def write_archive(source, dest, admit=lambda size: True):
    fd, tmp = tempfile.mkstemp(dir=dest.parent, prefix=".copy-")
    try:
        with os.fdopen(fd, "wb") as out, source.open("rb") as inp:
            encoder = zstd.ZstdCompressor(level=3, write_checksum=True)
            _, size = encoder.copy_stream(inp, out, size=os.fstat(inp.fileno()).st_size)
            out.flush()
            os.fsync(out.fileno())
        if not _verify(Path(tmp), dest.name.split("-")[-1]):
            raise ValueError("uncompressed handoff")
        if not admit(size):
            return None
        os.replace(tmp, dest)
        return size
    finally:
        Path(tmp).unlink(missing_ok=True)


def sync(root, disk, limit, *, migrate=False):
    items = {}
    legacy = []
    for path in disk.iterdir():
        if not NAME.fullmatch(path.name):
            continue
        marker = root / (path.name + ".ok")
        try:
            info = path.stat()
            stamp = marker.stat() if marker.exists() else None
            if not stamp or info.st_ctime_ns > stamp.st_ctime_ns:
                # Recover interrupted confirmations and detect damaged frames.
                if _verify(path, path.name.split("-")[-1]):
                    _confirm(marker, info.st_size, stamp.st_mtime_ns if stamp else None)
                else:
                    marker.write_bytes(b"")
                stamp = marker.stat()
            items[path] = info.st_size
            if migrate and not stamp.st_size:
                legacy.append((info.st_ino, path))
        except (ValueError, zstd.ZstdError):
            marker.unlink(missing_ok=True)
            path.unlink(missing_ok=True)
        except FileNotFoundError:
            continue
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
            if shutil.disk_usage(disk).free < size + 2*GIB:
                source.unlink(missing_ok=True)
                continue
            # Never trim for an oversized, corrupt or unadmittable handoff.
            previous = items.get(dest, 0)
            size = write_archive(source, dest, lambda n: n <= limit and admit(dest, n - previous))
            if size is not None:
                used += size - previous
                items[dest] = size
                _confirm(root / (dest.name + ".ok"), size)
        except (ValueError, zstd.ZstdError):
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
    # Keep serving both formats during migration. Bound time between heartbeats
    # and new handoffs. A restart resumes at the remaining empty markers.
    deadline = time.monotonic() + 6
    pending = False
    for _, path in sorted(legacy):
        if time.monotonic() >= deadline:
            pending = True
            break
        marker = root / (path.name + ".ok")
        if path not in items or not marker.exists() or marker.stat().st_size:
            continue
        if shutil.disk_usage(disk).free < items[path] + 2*GIB:
            break
        try:
            size = write_archive(path, path, lambda n: used - items[path] + n <= limit)
            if size is not None:
                used += size - items[path]
                _confirm(marker, size, last_use(path))
        except (ValueError, zstd.ZstdError):
            logging.getLogger(__name__).warning("HDD conversion verification failed for %s", path.name)
    stage = root / "status.tmp"
    stage.write_text(json.dumps({"at": time.time(), "used": used, "limit": limit}))
    stage.replace(root / "status")
    return pending


def reader(root, disk):
    class Handler(socketserver.StreamRequestHandler):
        def handle(self):
            try:
                self.connection.settimeout(2)
                name = self.rfile.readline(100).decode("ascii").strip()
                if NAME.fullmatch(name):
                    with (disk / name).open("rb") as source:
                        # Decode in bounded pieces but avoid a syscall per
                        # compressed KiB for high-entropy data.
                        batch = bytearray()
                        for block in _blocks(source):
                            batch.extend(block)
                            if len(batch) >= 256 * 1024:
                                self.connection.sendall(batch)
                                batch.clear()
                        if batch:
                            self.connection.sendall(batch)
                        os.utime(root / (name + ".ok"), None)
            except (OSError, UnicodeError):
                return
            except (ValueError, zstd.ZstdError):
                (root / (name + ".ok")).unlink(missing_ok=True)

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
                if sync(root, disk, limit, migrate=True):
                    continue
            except OSError as error:
                print("HDD cache maintenance deferred:", type(error).__name__, error.errno, flush=True)
            for _ in range(10):
                time.sleep(1)
                if next(root.glob("*.put"), None):
                    break


if __name__ == "__main__":
    os.umask(0o077)
    serve(Path("/bridge"), Path("/cold/bundles"), 160 * GIB)

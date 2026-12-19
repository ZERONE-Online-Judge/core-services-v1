"""Optional HDD copy of immutable bundles, outside the judge request path.

The worker sees a private handoff directory, not the database or credentials.
Only Core creates hard links there. A stalled disk cannot block SSD eviction.
"""
import hashlib
import json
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

GIB = 1024**3
CHUNK = 1024**2
MAX_AGE = 7 * 86400
NAME = re.compile(r"(contest|problems|editor)-[a-f0-9]{64}")
SCHEMA = """
CREATE TABLE IF NOT EXISTS prepared_cold (
    service TEXT NOT NULL, key TEXT NOT NULL, hash TEXT NOT NULL, size INTEGER NOT NULL,
    confirmed INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(service,key),
    FOREIGN KEY(service,key) REFERENCES prepared_bundles(service,key) ON DELETE CASCADE
);
"""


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


def maintain(store):
    """Stage only idle bundles. Keep hot data available during the copy."""
    root = bridge(store)
    if not store.settings.prepared_artifacts_enabled or not status(store):
        return
    now = time.time()
    with store.connect() as db:
        rows = db.execute("""SELECT b.service,b.key,b.hash,b.size,b.updated_at FROM prepared_bundles b
            WHERE b.state='ready' AND b.updated_at<? AND b.updated_at>?
            AND NOT EXISTS(SELECT 1 FROM prepared_dependencies d JOIN jobs j ON j.core_id=d.core_id
              WHERE d.service=b.service AND d.bundle_key=b.key AND j.status IN ('waiting','preparing','judging','running'))
            ORDER BY b.updated_at""", (now - 6*3600, now - MAX_AGE)).fetchall()
        copies = db.execute("SELECT service,key,hash,confirmed FROM prepared_cold").fetchall()
    changed_copies = []
    for service, key, h, confirmed in copies:
        present = archived(store, service, h)
        if present != confirmed:
            changed_copies.append((int(present), service, key, h))
    queued = pending_bytes = 0
    for path in root.glob("*.put"):
        try:
            pending_bytes += path.stat().st_size
            queued += 1
        except FileNotFoundError:
            continue
    retire = []
    staged = []
    known = {(service, key, h) for service, key, h, _ in copies}
    for service, key, h, size, updated in rows:
        if archived(store, service, h):
            if (service, key, h) not in known:
                staged.append((service, key, h, size))
            if updated < now - 86400 and len(retire) < 50:
                retire.append((service, key, h, size, updated))
            continue
        if queued >= 32 or pending_bytes + size > GIB:
            continue
        target = root / f"{service}-{h}.put"
        try:
            os.link(store.artifact_path(service, h), target)
        except (FileExistsError, FileNotFoundError):
            continue
        queued += 1
        pending_bytes += size
        staged.append((service, key, h, size))
    if not staged and not retire and not changed_copies:
        return
    with store.connect(write=True) as db:
        db.executemany("UPDATE prepared_cold SET confirmed=? WHERE service=? AND key=? AND hash=?", changed_copies)
        for service, key, h, size in staged + [r[:4] for r in retire]:
            db.execute("""INSERT OR REPLACE INTO prepared_cold SELECT service,key,hash,size,?
                FROM prepared_bundles WHERE service=? AND key=? AND hash=? AND state='ready'""",
                (int(archived(store, service, h)), service, key, h))
        for service, key, h, size, updated in retire:
            if not archived(store, service, h):
                continue
            changed = db.execute("""UPDATE prepared_bundles SET state='evicted',hash=NULL,size=NULL
                WHERE service=? AND key=? AND hash=? AND state='ready' AND updated_at=?
                AND NOT EXISTS(SELECT 1 FROM job_artifacts WHERE service=? AND hash=?)
                AND NOT EXISTS(SELECT 1 FROM prepared_dependencies d JOIN jobs j ON j.core_id=d.core_id
                  WHERE d.service=? AND d.bundle_key=? AND j.status IN ('waiting','preparing','judging','running'))""",
                (service, key, h, updated, service, h, service, key)).rowcount
            if changed:
                db.execute("""DELETE FROM artifacts WHERE service=? AND hash=?
                    AND NOT EXISTS(SELECT 1 FROM prepared_bundles WHERE service=? AND hash=? AND state='ready')""",
                    (service, h, service, h))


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


def write_archive(source, dest):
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
        os.replace(tmp, dest)
    finally:
        Path(tmp).unlink(missing_ok=True)


def sync(root, disk, limit):
    now = time.time()
    items = []
    for f in disk.iterdir():
        if NAME.fullmatch(f.name):
            info = f.stat()
            items.append((info.st_mtime, info.st_size, f))
    items.sort()
    used = sum(size for _, size, _ in items)
    pending = [p for p in root.glob("*.put") if NAME.fullmatch(p.stem)]
    needed = sum(p.stat().st_size for p in pending)
    for stamp, size, dest in items:
        if stamp >= now - MAX_AGE and used + needed <= limit:
            break
        (root / (dest.name + ".ok")).unlink(missing_ok=True)
        dest.unlink(missing_ok=True)
        used -= size
    for source in pending:
        size = source.stat().st_size
        if size + used > limit or shutil.disk_usage(disk).free < size + 2*GIB:
            source.unlink(missing_ok=True)
            continue
        dest = disk / source.stem
        try:
            previous = dest.stat().st_size if dest.exists() else 0
            write_archive(source, dest)
            (root / (dest.name + ".ok")).touch()
            used += size - previous
        except ValueError:
            pass
        finally:
            source.unlink(missing_ok=True)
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
            sync(root, disk, limit)
            time.sleep(10)


if __name__ == "__main__":
    os.umask(0o077)
    serve(Path("/bridge"), Path("/cold/bundles"), 160 * GIB)

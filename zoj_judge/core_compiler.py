"""Core-only leases for portable checker builds. No agent or Docker API access."""
import asyncio
import hashlib
import hmac
import json
import logging
from pathlib import Path
import secrets
import shutil
import socket
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor

from zoj_judge_formats.prepared import CHECKER_PROTOCOL, MAX_CHECKER_BYTES, MAX_MEMBER, canonical
from . import packed
from .store import JudgeError, digest

LOG = logging.getLogger(__name__)
NAME = "Core · 검사기 컴파일"
LEASE = 240
CHUNK = 1024**2


def claim(store, available):
    """Only pick precompilations. Foreground dependencies precede proactive work."""
    count = min(available, store.settings.core_checker_slots)
    if count <= 0:
        return []
    waiting = """FROM jobs j JOIN queues q ON q.service=j.service
                 WHERE j.kind='judge-checker-build-v1' AND j.status='waiting' AND q.paused=0"""
    with store.connect() as db:
        if not db.execute("SELECT 1 " + waiting + " LIMIT 1").fetchone():
            return []
    with store.connect(write=True) as db:
        now = time.time()
        active = db.execute("""SELECT COUNT(*) FROM jobs WHERE kind=? AND node_id IS NULL
            AND status='running'""", (CHECKER_PROTOCOL,)).fetchone()[0]
        count = min(count, store.settings.core_checker_slots - active)
        if count <= 0:
            return []
        rows = db.execute("""SELECT j.core_id, j.service, j.assignment """ + waiting + """
            ORDER BY EXISTS (SELECT 1 FROM prepared_checkers c
              JOIN prepared_dependencies d ON d.checker_key=c.key JOIN jobs f ON f.core_id=d.core_id
              WHERE c.job_id=j.core_id AND f.status='waiting' AND f.queue='normal') DESC,
              j.created_at,j.core_id LIMIT ?""", (count,)).fetchall()
        tasks = []
        for row in rows:
            token = secrets.token_urlsafe(32)
            db.execute("""UPDATE jobs SET status='running',node_name=?,lease_hash=?,lease_until=?,
                first_assigned_at=COALESCE(first_assigned_at,?),assigned_at=?,updated_at=?,attempts=attempts+1
                WHERE core_id=?""", (NAME, digest(token), now + LEASE, now, now, now, row["core_id"]))
            tasks.append((row, token))
        return tasks


def leased(db, uid, token):
    row = db.execute("SELECT * FROM jobs WHERE core_id=?", (uid,)).fetchone()
    if (not row or row["kind"] != CHECKER_PROTOCOL or row["node_id"] is not None
            or row["node_name"] != NAME or row["status"] != "running"
            or not row["lease_until"] or row["lease_until"] <= time.time()
            or not hmac.compare_digest(row["lease_hash"] or "", digest(token))):
        raise JudgeError(409, "lease_conflict")
    return row


def compile_archive(store, service, job, destination):
    from zoj_judge_formats.prepared import checker_spec, identity
    spec = checker_spec(job)
    if not spec or identity(spec) != job.get("checker_build_key"):
        raise ValueError("checker build identity differs")
    inputs = [item["sha256"] for item in spec["inputs"]]
    if {"artifact://" + h for h in inputs} != {f["url"] for f in job["package_files"]}:
        raise ValueError("checker inputs differ")
    with socket.socket(socket.AF_UNIX) as sock:
        sock.settimeout(165)
        sock.connect(str(store.settings.database_path.parent / "checker-rpc/compile.sock"))
        sock.sendall(b"B")
        with sock.makefile("rwb") as stream:
            if stream.readline(32) != b"ready\n":
                raise ConnectionError("Core compiler busy")
            with packed.inputs(store, service, set(inputs)) as (sizes, member):
                lengths = [sizes[h] for h in inputs]
                if max(lengths) > MAX_MEMBER or sum(lengths) > MAX_CHECKER_BYTES:
                    raise ValueError("checker inputs exceed capacity")
                stream.write(canonical({"spec": spec, "sizes": lengths}).encode() + b"\n")
                for checksum in inputs:
                    with member(checksum) as source:
                        shutil.copyfileobj(source, stream, CHUNK)
                stream.flush()
            sock.shutdown(socket.SHUT_WR)
            size = 0
            sha = hashlib.sha256()
            while chunk := stream.read(CHUNK):
                size += len(chunk)
                if size > MAX_CHECKER_BYTES:
                    raise ValueError("checker package exceeds capacity")
                destination.write(chunk)
                sha.update(chunk)
    destination.flush()
    destination.seek(0)
    prefix = destination.read(2048)
    if not prefix.startswith(b"PK\x03\x04"):
        if b"checker compile failed" in prefix:
            raise ValueError("checker compile failed")
        raise OSError("Core compiler produced no archive")
    return size, sha.hexdigest()


def execute(store, row, token):
    uid = row["core_id"]
    with tempfile.NamedTemporaryFile(dir=store.settings.artifact_dir / "incoming",
                                     prefix="core-checker-", delete=False) as out:
        path = Path(out.name)
        try:
            size, checksum = compile_archive(store, row["service"], json.loads(row["assignment"]), out)
            out.close()
            store.prepared.complete_checker(uid, None, token, path=path, checksum=checksum, size=size)
            return
        except Exception as exc:
            LOG.warning("Core checker build %s: %s", uid, type(exc).__name__)
            error = "checker compile failed" if str(exc) == "checker compile failed" else "Core checker unavailable"
        finally:
            path.unlink(missing_ok=True)
    try:
        store.prepared.complete_checker(uid, None, token, error=error)
    except JudgeError as exc:
        if exc.code != "lease_conflict":
            raise


async def run(store):
    slots = store.settings.core_checker_slots
    pool = ThreadPoolExecutor(max_workers=slots, thread_name_prefix="checker")
    running = set()
    try:
        while True:
            try:
                for task in list(running):
                    if task.done():
                        running.remove(task)
                        task.result()
                for row, token in await asyncio.to_thread(claim, store, slots - len(running)):
                    running.add(pool.submit(execute, store, row, token))
            except Exception:
                LOG.exception("Core checker queue error")
            await asyncio.sleep(.25)
    finally:
        pool.shutdown(wait=False)

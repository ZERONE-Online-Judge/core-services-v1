"""The archive test server uses a private Unix socket and disposable data."""
import base64
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import time
from uuid import uuid4

import psycopg
import pytest

from test_shared_judge import (
    ADMIN, PREFIX, admin_permissions, assignment, claim, client, final, headers,
    register, settings, submit,
)
from zoj_judge import archive, history
from zoj_judge.store import Store


@pytest.fixture(scope="module")
def socket(tmp_path_factory):
    if shutil.which("initdb"):
        bin_dir = Path(shutil.which("initdb")).parent
    elif shutil.which("pg_config"):
        bin_dir = Path(subprocess.check_output(["pg_config", "--bindir"], text=True).strip())
    else:
        pytest.skip("Local PostgreSQL server tools required")
    if os.getuid() == 0 or not (bin_dir / "initdb").is_file():
        pytest.skip("Run with PostgreSQL binaries as a non-root user")
    root = tmp_path_factory.mktemp("archive")
    root.chmod(0o700)
    pg = root / "pgdata"
    subprocess.run([bin_dir / "initdb", "-U", "postgres", "-D", pg, "-A", "trust", "-E", "UTF8",
                    "--locale=C", "--no-sync"], check=True)
    ctl = [bin_dir / "pg_ctl", "-D", pg, "-l", root / "log"]
    subprocess.run([*ctl, "-o", f"-h '' -k {root}", "start"], check=True)
    try:
        with psycopg.connect(host=str(root), user="postgres", autocommit=True) as conn:
            conn.execute("CREATE DATABASE judge_logs")
        schema = Path(__file__).parents[1] / "deploy/judge-archive/01-init.sql"
        with psycopg.connect(host=str(root), user="postgres", dbname="judge_logs") as conn:
            conn.execute(schema.read_text())
        yield root
    finally:
        subprocess.run([*ctl, "stop", "-m", "fast"], check=True)


def enable(settings, socket):
    settings.archive_socket = socket
    (socket / "free-kib").write_text(str(128 * 1024**2))
    store = Store(settings)
    store.initialize()
    return store


def expire(store, uid, age=7 * 86400 + 1):
    with store.connect(write=True) as db:
        db.execute("UPDATE jobs SET finished_at=? WHERE core_id=?", (time.time() - age, uid))


def test_disconnected_archive_never_purges_even_if_config_lost(client, settings, tmp_path):
    assert submit(client, "problems", "outage").status_code == 202
    active, = claim(client, register(client))
    assert final(client, active).status_code == 200
    uid = active["judge_job_id"]
    store = enable(settings, tmp_path)
    expire(store, uid)
    with pytest.raises(psycopg.Error):
        archive.migrate(store)
    store.maintenance()
    settings.archive_socket = None
    store.maintenance()
    with store.connect() as db:
        assert db.execute("SELECT count(*) FROM jobs").fetchone()[0] == 1
        with pytest.raises(sqlite3.IntegrityError):
            db.execute("DELETE FROM jobs")
    assert history.history(store, job_id=uid)["items"][0]["verdict"] == "accepted"


@pytest.mark.parametrize("detached", [True, False])
def test_roundtrip_and_crash_after_commit(client, admin_permissions, settings, socket, monkeypatch, detached):
    ref = str(uuid4())
    job = assignment()
    job["submission"]["submission_kind"] = "participant"
    job["testcases"][0].update(testcase_id="original", input_sha256="a"*64, output_sha256="b"*64)
    assert submit(client, "contest", "roundtrip", job, reference_headers={"X-ZOJ-Source-Job-Id":ref}).status_code == 202
    active, = claim(client, register(client))
    uid = active["judge_job_id"]
    raw = b"private output"
    case = {"index":1, "verdict":"wrong_answer", "attempts":1,
            "out":{"size":len(raw), "data":base64.b64encode(raw).decode()}}
    response = final(client, active, final_status="wrong_answer", failed_testcase_order=1,
                     judge_message="hidden" * (300 if detached else 1),
                     testcase_results=[{"index":1,"final_status":"wrong_answer"}], operator_cases=[case])
    assert response.status_code == 200, response.text
    store = enable(settings, socket)
    expire(store, uid, 7 * 86400 - 120)
    assert not archive.migrate(store)
    with store.connect() as db:
        assert bool(db.execute("SELECT result_file FROM jobs").fetchone()[0]) == detached
    expire(store, uid)
    path = f"{PREFIX}/admin/history"
    timeline = f"{PREFIX}/contest/progress-history/{ref}"
    inspect = f"{path}/{uid}/inspection"
    admin_permissions.add("judge.inspection.view")

    def snapshot():
        data = []
        for url, auth in [(path, ADMIN), (path + "?job_id=" + uid, ADMIN), (inspect, ADMIN),
                          (timeline, headers("contest"))]:
            response = client.get(url, headers=auth)
            assert response.status_code == 200, response.text
            data.append(response.json()["data"])
            if url != inspect:
                assert "hidden" not in response.text and "private output" not in response.text
        return data

    before = snapshot()
    assert before[2]["actual"]["text"] == raw.decode()
    with monkeypatch.context() as m:
        def crash(*args):
            raise OSError("interrupted")
        m.setattr(archive, "_publish", crash)
        with pytest.raises(OSError):
            archive.migrate(store)
    store.maintenance()
    assert snapshot() == before
    assert not archive.migrate(store)
    store.maintenance()
    assert not list((settings.artifact_dir / "results").iterdir())
    with store.connect() as db:
        assert not db.execute("SELECT 1 FROM jobs").fetchone()
        assert db.execute("SELECT count(*) FROM judge_archive_index").fetchone()[0] == 1
    assert snapshot() == before
    admin_permissions.remove("judge.inspection.view")
    assert client.get(inspect, headers=ADMIN).status_code == 403
    assert client.get(timeline, headers=headers("problems")).status_code == 401
    assert submit(client, "editor", "newer").status_code == 202
    assert [i["id"] for i in history.history(store)["items"]] == ["newer", "roundtrip"]
    assert history.history(store, service="contest", q="round") == before[0]
    settings.archive_socket = settings.artifact_dir
    assert client.get(path + "?job_id=" + uid, headers=ADMIN).status_code == 503
    assert client.get(path + "?service=editor", headers=ADMIN).status_code == 200


def test_quota_stale_probe_and_mixed_pages(client, settings, socket):
    store = enable(settings, socket)
    with store.connect(write=True) as db:
        db.executemany("""INSERT INTO jobs(core_id,service,id,fingerprint,assignment,capabilities,
            queue,kind,status,created_at,updated_at,finished_at) VALUES(?,'editor',?,'','{}','[]',
            'normal','judge','completed',0,0,?)""", [
            (uuid4().hex, "item-" + str(i), 1 if i%2 else time.time()) for i in range(110)])
    first = history.history(store)
    second = history.history(store, cursor=first["next_cursor"])
    settings.archive_limit_bytes = 1024
    assert not archive.migrate(store)
    settings.archive_limit_bytes = 160 * 1024**3
    probe = socket / "free-kib"
    probe.write_text("12")
    assert not archive.migrate(store)
    os.utime(probe, (0, 0))
    with pytest.raises(OSError):
        archive.migrate(store)
    with store.connect() as db:
        assert db.execute("SELECT count(*) FROM jobs").fetchone()[0] == 110
    probe.write_text(str(128 * 1024**2))
    assert not archive.migrate(store)
    assert first == history.history(store)
    assert second == history.history(store, cursor=first["next_cursor"])
    with store.connect() as db:
        assert db.execute("SELECT count(*) FROM jobs").fetchone()[0] == 55
    with archive.connect(settings) as pg, pytest.raises(psycopg.errors.InsufficientPrivilege):
        pg.execute("DELETE FROM judge_logs")


def test_damaged_file_cannot_erase_or_block_other_jobs(client, settings, socket):
    node = register(client)
    for name in ("corrupt", "normal"):
        assert submit(client, "problems", name).status_code == 202
        job, = claim(client, node)
        assert final(client, job, judge_message="x"*3000).status_code == 200
    store = enable(settings, socket)
    with store.connect(write=True) as db:
        db.execute("UPDATE jobs SET finished_at=1")
        result = db.execute("SELECT result_file FROM jobs WHERE id='corrupt'").fetchone()[0]
    path = store.settings.artifact_dir / "results" / result
    raw = path.read_bytes()
    path.write_bytes(raw.replace(b"xxxxx", b"yyyyy"))
    archive.migrate(store)
    store.maintenance()
    with store.connect() as db:
        assert [r[0] for r in db.execute("SELECT id FROM jobs")] == ["corrupt"]
        assert [r[0] for r in db.execute("SELECT id FROM judge_archive_index")] == ["normal"]
        db.execute("UPDATE judge_archive_retry SET retry_after=0")
    assert path.is_file()
    path.write_bytes(raw)
    archive.migrate(store)
    store.maintenance()
    with store.connect() as db:
        assert db.execute("SELECT count(*) FROM judge_archive_index").fetchone()[0] == 2
        assert not db.execute("SELECT 1 FROM judge_archive_retry").fetchone()
    assert not path.exists()

from hashlib import sha256
from urllib.parse import urlsplit
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from zoj_judge.main import create_app
from zoj_judge.settings import Settings
from zoj_judge.store import Store
from zoj_judge_formats.catalog import (
    CATALOG_ID, CATALOG_DIGEST, CATALOG_CAPABILITY, PROFILES, INTERNAL_PROFILE_IDS,
    assignment_profile, runtime_profile_id, bundle_profile,
)
from zoj_judge_formats.snapshot_limits import MAX_SOURCE


PREFIX = "/api/judge/v1"
AGENT = "/api/internal/judge"
KEYS = {"contest": "c" * 32, "editor": "e" * 32, "problems": "p" * 32}
NODE_SECRET = "n" * 32
ADMIN_SESSION = "session_fixture_" + "a" * 30
ADMIN = {"Authorization": f"Bearer {'a' * 32}", "X-Core-Admin-Session": ADMIN_SESSION}


def headers(service):
    return {"Authorization": f"Bearer {KEYS[service]}"}


def assignment(output="yes"):
    return {
        **assignment_profile("python311"),
        "submission": {"submission_id": "sample", "language": "python311", "source_code": f"print({output!r})"},
        "problem": {"time_limit_ms": 1000, "memory_limit_mb": 128},
        "testcases": [{"display_order": 1, "input_text": "", "output_text": output + "\n"}],
    }


@pytest.fixture
def settings(tmp_path):
    return Settings(database_path=tmp_path / "judge.sqlite3", artifact_dir=tmp_path / "files",
                    public_origin="http://judge.test", client_secrets=KEYS, node_secrets={"runner": NODE_SECRET},
                    admin_secret="a" * 32, inline_result_bytes=1024)


@pytest.fixture
def admin_permissions(monkeypatch):
    permissions = {"judge.queue.view", "judge.server.view", "judge.server.update", "judge.policy.update", "judge.job.cancel"}

    def introspect(settings, session):
        assert session == ADMIN_SESSION
        return permissions

    monkeypatch.setattr("zoj_judge.main.admin_session_permissions", introspect)
    return permissions


@pytest.fixture
def client(settings, admin_permissions):
    with TestClient(create_app(settings)) as browser:
        yield browser


def test_admin_actions_require_live_independent_service_permissions(client, admin_permissions):
    node = register(client)
    stats = f"{PREFIX}/admin/stats"
    targets = f"{PREFIX}/admin/actions/lookup"
    queue = f"{PREFIX}/admin/queues/contest"
    node_path = f"{PREFIX}/admin/nodes/{node}"
    cancellation = f"{PREFIX}/admin/contest/jobs/unknown"
    assert client.get(stats, headers={"Authorization": ADMIN["Authorization"]}).status_code == 401

    admin_permissions.clear()
    admin_permissions.add("judge.queue.view")
    result = client.get(stats, headers=ADMIN).json()["data"]
    assert result["services"] and result["nodes"] == []
    assert client.get(f"{node_path}/logs", headers=ADMIN).status_code == 403
    assert client.put(queue, json={"paused": True}, headers=ADMIN).status_code == 403
    assert client.delete(cancellation, headers=ADMIN).status_code == 403
    assert client.get(targets, headers=ADMIN).status_code == 403

    admin_permissions.clear()
    admin_permissions.add("judge.server.view")
    result = client.get(stats, headers=ADMIN).json()["data"]
    assert result["services"] == {} and result["nodes"][0]["id"] == node
    assert client.get(f"{node_path}/logs", headers=ADMIN).status_code == 200
    assert client.put(node_path, json={"enabled": False}, headers=ADMIN).status_code == 403

    admin_permissions.clear()
    admin_permissions.add("judge.policy.update")
    assert client.get(stats, headers=ADMIN).status_code == 403
    assert client.put(queue, json={"paused": True}, headers=ADMIN).status_code == 200

    assert submit(client, "contest", "cancel-ready").status_code == 202
    admin_permissions.clear()
    admin_permissions.add("judge.job.cancel")
    result = client.get(targets, params={"q": "cancel", "service": "contest"}, headers=ADMIN).json()["data"]
    assert result["nodes"] == [] and len(result["jobs"]) == 1
    assert set(result["jobs"][0]) == {"id", "service", "status", "created_at"}
    assert result["jobs"][0]["id"] == "cancel-ready"
    admin_permissions.clear()
    admin_permissions.add("judge.server.update")
    result = client.get(targets, params={"q": "runner"}, headers=ADMIN).json()["data"]
    assert result == {"nodes": [{"id": node, "name": "runner", "enabled": True}], "jobs": []}


def submit(client, service, job_id, value=None, capabilities=None, queue="normal", reference_headers=None):
    return client.post(f"{PREFIX}/{service}/jobs", headers=headers(service) | (reference_headers or {}), json={
        "id": job_id, "assignment": value or assignment(), "required_capabilities": capabilities or [], "queue": queue,
    })


def status(client, service, job_id):
    return client.get(f"{PREFIX}/{service}/jobs/{job_id}", headers=headers(service))


def register(client, slots=3, capabilities=None):
    response = client.post(AGENT + "/nodes/register", json={
        "node_name": "runner", "node_secret": NODE_SECRET, "total_slots": slots, "agent_version": "agent-test",
        "execution_capabilities": [*(capabilities or []), CATALOG_CAPABILITY], "execution_revision": "revision1",
        "catalog_id": CATALOG_ID, "catalog_digest": CATALOG_DIGEST,
        "runtime_profile_ids": [*(p["profile_id"] for p in PROFILES.values()), *INTERNAL_PROFILE_IDS],
    })
    assert response.status_code == 200, response.text
    return response.json()["data"]["judge_node_id"]


def claim(client, node, count=10):
    response = client.post(f"{AGENT}/nodes/{node}/assignments:claim", json={"node_secret": NODE_SECRET, "max_count": count})
    assert response.status_code == 200, response.text
    return response.json()["data"]["jobs"]


def final(client, job, **values):
    return client.post(f"{AGENT}/jobs/{job['judge_job_id']}/result", json={
        "node_secret": NODE_SECRET, "lease_token": job["lease_token"], "final_status": "accepted", **values,
    })


def test_claim_uses_current_request_after_stale_full_heartbeat(client, settings, monkeypatch):
    node = register(client, slots=1)
    for job_id in ("finished-slot", "next-slot"):
        assert submit(client, "contest", job_id).status_code == 202
    [first] = claim(client, node, count=1)
    heartbeat = client.post(f"{AGENT}/nodes/{node}/heartbeat", json={
        "node_secret": NODE_SECRET, "total_slots": 1, "free_slots": 0, "running_job_count": 1,
    })
    assert heartbeat.status_code == 200
    assert final(client, first).status_code == 200
    with Store(settings).connect() as db:
        assert db.execute("SELECT free_slots FROM nodes WHERE id=?", (node,)).fetchone()[0] == 0

    original = Store.claim
    calls = []

    def only_first_poll(store, *args):
        calls.append(args)
        assert len(calls) == 1, "A fresh free slot must not wait for another heartbeat or poll"
        return original(store, *args)

    monkeypatch.setattr(Store, "claim", only_first_poll)
    response = client.post(f"{AGENT}/nodes/{node}/assignments:claim", json={
        "node_secret": NODE_SECRET, "max_count": 1, "wait_seconds": 60,
    })
    assert response.status_code == 200
    [second] = response.json()["data"]["jobs"]
    assert second["judge_job_id"] != first["judge_job_id"]
    assert len(calls) == 1


def test_zero_claim_does_not_assign_and_api_validation_stays_unchanged(client, settings):
    node = register(client, slots=1)
    assert submit(client, "contest", "waiting").status_code == 202
    assert Store(settings).claim(node, NODE_SECRET, 0) == []
    route = f"{AGENT}/nodes/{node}/assignments:claim"
    assert client.post(route, json={"node_secret": NODE_SECRET, "max_count": 0}).status_code == 422
    assert client.post(route, json={"node_secret": "wrong", "max_count": 1}).status_code == 403
    waiting = status(client, "contest", "waiting").json()["data"]
    assert waiting["status"] == "waiting" and waiting["attempts"] == 0


def global_job_id(settings, service, external_id):
    """Read the global lease ID; public service responses retain local IDs."""
    with Store(settings).connect() as db:
        return db.execute("SELECT core_id FROM jobs WHERE service=? AND id=?", (service, external_id)).fetchone()[0]


@pytest.mark.parametrize("include_null", [False, True])
def test_claim_without_allowlist_keeps_legacy_three_argument_call(client, settings, monkeypatch, include_null):
    node = register(client, slots=1)
    assert submit(client, "contest", "legacy-body").status_code == 202
    original = Store.claim
    calls = []

    def legacy(store, node_id, secret, max_count):
        calls.append((node_id, secret, max_count))
        return original(store, node_id, secret, max_count)

    monkeypatch.setattr(Store, "claim", legacy)
    body = {"node_secret": NODE_SECRET, "max_count": 1, "wait_seconds": 0}
    if include_null:
        body["job_ids"] = None
    response = client.post(f"{AGENT}/nodes/{node}/assignments:claim", json=body)
    assert response.status_code == 200
    assert len(response.json()["data"]["jobs"]) == 1
    assert calls == [(node, NODE_SECRET, 1)]


@pytest.mark.parametrize("bad", [
    [], ["a" * 32] * 101, "a" * 32, {}, [None], [False], [123], [""],
    ["a" * 31], ["a" * 33], ["A" * 32], [" " + "a" * 32], ["' OR 1=1 --"],
])
def test_invalid_claim_allowlist_never_falls_back_to_all_jobs(client, settings, bad):
    from zoj_judge.store import JudgeError

    node = register(client, slots=1)
    assert submit(client, "contest", "must-stay-waiting").status_code == 202
    response = client.post(f"{AGENT}/nodes/{node}/assignments:claim", json={
        "node_secret": NODE_SECRET, "max_count": 1, "job_ids": bad,
    })
    assert response.status_code == 422
    with pytest.raises(JudgeError) as failure:
        Store(settings).claim(node, NODE_SECRET, 1, bad)
    assert failure.value.status == 422 and failure.value.code == "invalid_claim_filter"
    waiting = status(client, "contest", "must-stay-waiting").json()["data"]
    assert waiting["status"] == "waiting" and waiting["attempts"] == 0


def test_global_allowlist_does_not_match_same_local_ids_in_another_service(client, settings):
    node = register(client, slots=3)
    assert submit(client, "contest", "same-local-id", assignment("selected")).status_code == 202
    target = global_job_id(settings, "contest", "same-local-id")
    assert submit(client, "editor", "same-local-id", assignment("same-local")).status_code == 202
    # Even an external ID identical to a selected Core ID cannot cross-match.
    assert submit(client, "problems", target, assignment("looks-like-core-id")).status_code == 202
    response = client.post(f"{AGENT}/nodes/{node}/assignments:claim", json={
        "node_secret": NODE_SECRET, "max_count": 3, "job_ids": [target] * 100,
    })
    [job] = response.json()["data"]["jobs"]
    assert job["judge_job_id"] == target and job["submission"]["source_code"] == "print('selected')"
    assert status(client, "editor", "same-local-id").json()["data"]["attempts"] == 0
    assert status(client, "problems", target).json()["data"]["attempts"] == 0
    saved = status(client, "contest", "same-local-id").json()["data"]
    assert saved["agent_version"] == "agent-test" and saved["execution_revision"] == "revision1"
    # A syntactically valid local ID is still not a global ID.
    assert submit(client, "contest", "f" * 32).status_code == 202
    assert global_job_id(settings, "contest", "f" * 32) != "f" * 32
    assert client.post(f"{AGENT}/nodes/{node}/assignments:claim", json={
        "node_secret": NODE_SECRET, "max_count": 1, "job_ids": ["f" * 32],
    }).json()["data"]["jobs"] == []
    assert status(client, "contest", "f" * 32).json()["data"]["attempts"] == 0


def test_allowlist_keeps_queue_order_and_skips_earlier_unlisted_jobs(client, settings):
    node = register(client, slots=3)
    for job_id, queue in (("unlisted", "normal"), ("bulk-listed", "bulk"),
                          ("normal-first", "normal"), ("normal-second", "normal")):
        assert submit(client, "contest", job_id, assignment(job_id), queue=queue).status_code == 202
    ids = [global_job_id(settings, "contest", name) for name in ("bulk-listed", "normal-second", "normal-first")]
    response = client.post(f"{AGENT}/nodes/{node}/assignments:claim", json={
        "node_secret": NODE_SECRET, "max_count": 3, "job_ids": ids,
    })
    assert [job["submission"]["source_code"] for job in response.json()["data"]["jobs"]] == [
        "print('normal-first')", "print('normal-second')", "print('bulk-listed')",
    ]
    assert status(client, "contest", "unlisted").json()["data"]["attempts"] == 0


@pytest.mark.parametrize("gate", ["disabled", "service", "capability", "catalog", "profile", "paused", "secret"])
def test_allowlist_does_not_override_existing_eligibility(client, settings, gate):
    node = register(client, slots=1)
    required = ["not-supported"] if gate == "capability" else []
    assert submit(client, "contest", "selected-but-ineligible", capabilities=required).status_code == 202
    target = global_job_id(settings, "contest", "selected-but-ineligible")
    if gate == "disabled":
        Store(settings).update_node(node, False, None)
    elif gate == "service":
        Store(settings).update_node(node, None, ["editor"])
    elif gate == "paused":
        Store(settings).pause("contest", True)
    elif gate in {"catalog", "profile"}:
        column, value = ("catalog_digest", "0" * 64) if gate == "catalog" else ("runtime_profile_ids", "[]")
        with Store(settings).connect(write=True) as db:
            db.execute(f"UPDATE nodes SET {column}=? WHERE id=?", (value, node))
    response = client.post(f"{AGENT}/nodes/{node}/assignments:claim", json={
        "node_secret": "wrong" if gate == "secret" else NODE_SECRET, "max_count": 1, "job_ids": [target],
    })
    if gate == "secret":
        assert response.status_code == 403
    else:
        assert response.status_code == 200 and response.json()["data"]["jobs"] == []
    assert status(client, "contest", "selected-but-ineligible").json()["data"]["attempts"] == 0


def test_filtered_claims_keep_global_service_capacity(client, settings):
    node = register(client, slots=3)
    for name in ("running", "selected"):
        assert submit(client, "contest", name).status_code == 202
    store = Store(settings.model_copy(update={"concurrent_limits": {"contest": 1}}))
    assert len(store.claim(node, NODE_SECRET, 1, [global_job_id(settings, "contest", "running")])) == 1
    assert store.claim(node, NODE_SECRET, 1, [global_job_id(settings, "contest", "selected")]) == []
    assert status(client, "contest", "selected").json()["data"]["attempts"] == 0


def test_concurrent_allowlisted_claims_issue_only_one_lease(client, settings):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier

    node = register(client, slots=4)
    assert submit(client, "contest", "unlisted").status_code == 202
    assert submit(client, "contest", "one-lease").status_code == 202
    target = global_job_id(settings, "contest", "one-lease")
    barrier = Barrier(8)

    def request(_):
        barrier.wait(timeout=5)
        return Store(settings).claim(node, NODE_SECRET, 1, [target])

    with ThreadPoolExecutor(max_workers=8) as pool:
        jobs = [job for batch in pool.map(request, range(8)) for job in batch]
    assert len(jobs) == 1 and jobs[0]["judge_job_id"] == target
    assert status(client, "contest", "one-lease").json()["data"]["attempts"] == 1
    assert status(client, "contest", "unlisted").json()["data"]["attempts"] == 0


def test_allowlisted_claim_preserves_artifact_hmac_and_lease_protocol(client, settings):
    raw = b"public-artifact\n";checksum = sha256(raw).hexdigest()
    assert client.put(f"{PREFIX}/contest/artifacts/{checksum}", headers=headers("contest"), content=raw).status_code == 200
    value = assignment();value["testcases"][0].update(input_url="artifact://" + checksum)
    assert submit(client, "contest", "fresh-artifact", value).status_code == 202
    node = register(client, slots=1);target = global_job_id(settings, "contest", "fresh-artifact")
    response = client.post(f"{AGENT}/nodes/{node}/assignments:claim", json={
        "node_secret": NODE_SECRET, "max_count": 1, "job_ids": [target],
    })
    [job] = response.json()["data"]["jobs"]
    link = job["testcases"][0]["input_url"]
    assert client.get(link).content == raw
    assert client.get(link[:-1] + ("0" if link[-1] != "0" else "1")).status_code == 403
    assert client.post(f"{AGENT}/jobs/{target}/progress", json={
        "node_secret": NODE_SECRET, "lease_token": job["lease_token"], "status": "judging",
        "progress_current": 0, "progress_total": 1,
    }).status_code == 200
    assert final(client, job).status_code == 200
    assert client.get(link).status_code == 404


@pytest.mark.parametrize("slots,max_count,batch_limit", [(1, 1, 8), (3, 100, 8), (8, 100, 2)])
def test_concurrent_current_claims_keep_atomic_node_and_batch_capacity(
    client, settings, slots, max_count, batch_limit,
):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier

    node = register(client, slots=slots)
    total = slots + 5
    for index in range(total):
        assert submit(client, "contest", f"concurrent-{index}").status_code == 202
    assert client.post(f"{AGENT}/nodes/{node}/heartbeat", json={
        "node_secret": NODE_SECRET, "total_slots": slots, "free_slots": 0, "running_job_count": slots,
    }).status_code == 200
    store = Store(settings.model_copy(update={"claim_batch_limit": batch_limit}))
    gate = Barrier(12)

    def request(_):
        gate.wait(timeout=5)
        return store.claim(node, NODE_SECRET, max_count)

    with ThreadPoolExecutor(max_workers=12) as executor:
        results = list(executor.map(request, range(12)))
    jobs = [job for batch in results for job in batch]
    assert len(jobs) == slots
    assert len({job["judge_job_id"] for job in jobs}) == slots
    assert all(len(batch) <= min(max_count, batch_limit) for batch in results)
    with store.connect() as db:
        assert db.execute("SELECT COUNT(*) FROM jobs WHERE status='preparing'").fetchone()[0] == slots
        assert db.execute("SELECT COUNT(*) FROM jobs WHERE status='waiting'").fetchone()[0] == total - slots


def test_current_claim_preserves_global_service_caps_and_contest_priority(client, settings):
    settings.node_secrets["other-runner"] = settings.node_secrets["runner"]
    first = register(client, slots=3)
    second = client.post(AGENT + "/nodes/register", json={
        "node_name": "other-runner", "node_secret": NODE_SECRET, "total_slots": 3,
        "catalog_id": CATALOG_ID, "catalog_digest": CATALOG_DIGEST,
        "runtime_profile_ids": [p["profile_id"] for p in PROFILES.values()],
        "execution_capabilities": [CATALOG_CAPABILITY],
    }).json()["data"]["judge_node_id"]
    for node in (first, second):
        assert client.post(f"{AGENT}/nodes/{node}/heartbeat", json={
            "node_secret": NODE_SECRET, "total_slots": 3, "free_slots": 0, "running_job_count": 3,
        }).status_code == 200
    for service in KEYS:
        for index in range(2):
            assert submit(client, service, f"limited-{index}", assignment(service)).status_code == 202
    store = Store(settings.model_copy(update={"concurrent_limits": {service: 1 for service in KEYS}}))
    jobs = store.claim(first, NODE_SECRET, 100)
    assert [job["submission"]["source_code"] for job in jobs] == [
        "print('contest')", "print('problems')", "print('editor')",
    ]
    assert store.claim(second, NODE_SECRET, 100) == []
    assert final(client, jobs[0]).status_code == 200
    [replacement] = store.claim(second, NODE_SECRET, 100)
    assert replacement["submission"]["source_code"] == "print('contest')"


def test_queue_status_uses_current_eligible_slots_and_service_order(client, settings):
    path = f"{PREFIX}/problems/queue-status"
    assert client.get(path, headers=headers("editor")).status_code == 401
    assert client.get(path, headers=headers("problems")).json()["data"]["online_nodes"] == 0
    node = register(client, slots=3)
    assert submit(client, "problems", "bulk-problem", queue="bulk").status_code == 202
    assert submit(client, "problems", "normal-problem").status_code == 202
    assert submit(client, "problems", "special-problem", capabilities=["test-capability"]).status_code == 202
    assert submit(client, "contest", "contest-job").status_code == 202
    queued = client.get(path, headers=headers("problems")).json()["data"]
    assert queued == {
        "waiting_count": 3, "active_count": 0, "online_nodes": 1, "eligible_slots": 2, "free_slots": 2,
        "uncontested_free_slots": 2, "paused": False, "competing_work": False,
        "typical_job_seconds": None, "shared_delay_seconds": 0,
        "waiting_positions": {"normal-problem": 0, "bulk-problem": 2},
    }
    assert client.put(f"{PREFIX}/admin/queues/contest", headers=ADMIN, json={"paused": True}).status_code == 200
    claimed = claim(client, node)
    assert len(claimed) == 2
    active = client.get(path, headers=headers("problems")).json()["data"]
    assert (active["active_count"], active["free_slots"], active["competing_work"]) == (2, 0, False)
    for job in claimed:
        assert final(client, job).status_code == 200
    for index in range(3):
        assert submit(client, "problems", f"sample-{index}").status_code == 202
        [job] = claim(client, node)
        assert final(client, job).status_code == 200
    with Store(settings).connect(write=True) as db:
        assert db.execute("SELECT count(*) FROM jobs WHERE service='problems' AND assigned_at IS NOT NULL").fetchone()[0] == 5
        db.execute("UPDATE jobs SET assigned_at=finished_at-8 WHERE status='completed'")
    assert client.get(path, headers=headers("problems")).json()["data"]["typical_job_seconds"] == 8
    assert client.put(f"{PREFIX}/admin/nodes/{node}", headers=ADMIN, json={"services": ["editor"]}).status_code == 200
    assert client.get(path, headers=headers("problems")).json()["data"]["eligible_slots"] == 0


def test_queue_status_measures_only_competition_for_shared_slots(client, settings):
    path = f"{PREFIX}/problems/queue-status"
    node = register(client, slots=1)
    assert submit(client, "editor", "editor-unmatched", capabilities=["unmatched"]).status_code == 202
    assert client.get(path, headers=headers("problems")).json()["data"]["uncontested_free_slots"] == 1
    for index, seconds in enumerate((8, 8, 8, 12, 26)):
        assert submit(client, "editor", f"editor-finished-{index}").status_code == 202
        [job] = claim(client, node)
        assert final(client, job).status_code == 200
        with Store(settings).connect(write=True) as db:
            db.execute("UPDATE jobs SET assigned_at=finished_at-? WHERE core_id=?", (seconds, job["judge_job_id"]))
    assert submit(client, "editor", "editor-running").status_code == 202
    assert len(claim(client, node)) == 1
    assert submit(client, "editor", "editor-waiting").status_code == 202
    assert submit(client, "problems", "problems-waiting").status_code == 202
    response = client.get(path, headers=headers("problems"))
    snapshot = response.json()["data"]
    assert snapshot["free_slots"] == snapshot["uncontested_free_slots"] == 0
    assert snapshot["competing_work"] and snapshot["shared_delay_seconds"] == 24
    assert snapshot["typical_job_seconds"] is None
    assert snapshot["waiting_positions"] == {"problems-waiting": 0}
    assert "editor-running" not in response.text and "editor-waiting" not in response.text and "unmatched" not in response.text
    assert client.put(f"{PREFIX}/admin/queues/editor", headers=ADMIN, json={"paused": True}).status_code == 200
    assert client.get(path, headers=headers("problems")).json()["data"]["shared_delay_seconds"] == 12


def test_queue_status_migrates_old_jobs_without_inventing_timings(client, settings):
    assert submit(client, "problems", "existing-job").status_code == 202
    store = Store(settings)
    with store.connect(write=True) as db:
        db.execute("ALTER TABLE jobs DROP COLUMN assigned_at")
    store.initialize()
    path = f"{PREFIX}/problems/queue-status"
    snapshot = client.get(path, headers=headers("problems")).json()["data"]
    assert snapshot["waiting_count"] == 1
    assert snapshot["typical_job_seconds"] is None


def test_admin_node_logs_require_admin_and_hide_agent_key(client):
    node = register(client)
    assert client.post(f"{AGENT}/nodes/{node}/logs", json={
        "node_secret": NODE_SECRET,
        "logs": [{"message": "ready"}, {"level": "warning", "message": "received " + NODE_SECRET}],
    }).status_code == 200
    path = f"{PREFIX}/admin/nodes/{node}/logs"
    assert client.get(path, headers=headers("contest")).status_code == 401
    response = client.get(path + "?limit=1", headers=ADMIN)
    assert response.status_code == 200
    assert [row["message"] for row in response.json()["data"]] == ["received [redacted]"]
    assert client.get(f"{PREFIX}/admin/nodes/missing/logs", headers=ADMIN).status_code == 404


def test_shared_job_actor_metadata_is_admin_only_and_preserves_first_reference(client):
    requester = str(uuid4())
    dispatch_source = str(uuid4())
    actor_header = "X-ZOJ-Actor-Account-Id"
    source_header = "X-ZOJ-Source-Job-Id"
    editor = submit(client, "editor", "metadata", reference_headers={actor_header: requester, source_header: dispatch_source})
    assert editor.status_code == 202 and requester not in editor.text
    assert submit(client, "editor", "metadata", reference_headers={actor_header: str(uuid4())}).status_code == 202
    contest = submit(client, "contest", "reference", reference_headers={actor_header: requester, source_header: dispatch_source})
    assert contest.status_code == 202 and dispatch_source not in contest.text
    invalid = submit(client, "problems", "invalid", reference_headers={actor_header: "no@example.test"})
    assert invalid.status_code == 202

    assert requester not in status(client, "editor", "metadata").text
    assert dispatch_source not in status(client, "contest", "reference").text
    assignments = claim(client, register(client))
    assert requester not in repr(assignments) and dispatch_source not in repr(assignments)

    path = f"{PREFIX}/admin/stats"
    assert client.get(path, headers=headers("contest")).status_code == 401
    services = client.get(path, headers=ADMIN).json()["data"]["services"]
    for view in ("active_jobs", "recent_jobs"):
        assert services["editor"][view][0]["actor_account_id"] == requester
        assert "source_job_id" not in services["editor"][view][0]
        assert services["contest"][view][0]["source_job_id"] == dispatch_source
        assert "actor_account_id" not in services["contest"][view][0]
        assert "actor_account_id" not in services["problems"][view][0]


def test_admin_active_jobs_keep_older_assignments_and_link_to_their_agent_logs(client, settings):
    for name in ("first", "second", "finished"):
        assert submit(client, "editor", name, assignment(name)).status_code == 202
    node = register(client, slots=4)
    claimed = {job["submission"]["source_code"]: job for job in claim(client, node)}
    assert len(claimed) == 3
    completed = claimed["print('finished')"]
    assert final(client, completed, judge_message="restricted result body").status_code == 200
    agent_ids = {name: claimed[f"print('{name}')"]["judge_job_id"] for name in ("first", "second")}
    processing = claimed["print('second')"]
    assert client.post(f"{AGENT}/jobs/{agent_ids['second']}/progress", json={
        "node_secret": NODE_SECRET, "lease_token": processing["lease_token"], "status": "judging",
        "progress_current": 1, "progress_total": 2,
    }).status_code == 200
    assert client.post(f"{AGENT}/nodes/{node}/logs", json={
        "node_secret": NODE_SECRET, "logs": [{"message": f"job={agent_ids['second']} stage=testcases:start"}],
    }).status_code == 200

    for index in range(22):
        assert submit(client, "editor", f"waiting-{index}", assignment("restricted input body")).status_code == 202
    assert submit(client, "contest", "first").status_code == 202
    with Store(settings).connect(write=True) as db:
        db.execute("UPDATE jobs SET created_at=100 WHERE service='editor' AND status IN ('preparing','judging')")
        db.execute("UPDATE jobs SET created_at=200 WHERE service='editor' AND status='waiting'")
        db.execute("UPDATE jobs SET created_at=300 WHERE service='editor' AND id='finished'")
        waiting_ids = [row["core_id"] for row in db.execute("SELECT core_id FROM jobs WHERE service='editor' AND status='waiting'")]

    path = f"{PREFIX}/admin/stats"
    assert client.get(path, headers=headers("editor")).status_code == 401
    response = client.get(path, headers=ADMIN)
    services = response.json()["data"]["services"]
    recent = services["editor"]["recent_jobs"]
    assert len(recent) == 20 and recent[0]["id"] == "finished" and recent[0]["result_available"]
    assert recent[0]["agent_job_id"] == completed["judge_job_id"] and recent[0]["node_id"] == node
    assert all(job["id"] not in agent_ids for job in recent)
    active = services["editor"]["active_jobs"]
    assert len(active) == 20
    assert [job["agent_job_id"] for job in active[:2]] == sorted(agent_ids.values(), reverse=True)
    assert all(job["node_id"] == node and job["created_at"] == 100 for job in active[:2])
    assert [job["agent_job_id"] for job in active[2:]] == sorted(waiting_ids, reverse=True)[:18]
    assert all(job["node_id"] is None and job["status"] == "waiting" for job in active[2:])
    assert [job["id"] for job in services["contest"]["active_jobs"]] == ["first"]
    assert services["problems"]["active_jobs"] == []
    row = next(job for job in active if job["id"] == "second")
    logs = client.get(f"{PREFIX}/admin/nodes/{row['node_id']}/logs", headers=ADMIN).json()["data"]
    assert any(f"job={row['agent_job_id']} " in log["message"] for log in logs)
    assert all(value not in response.text for value in ("restricted result body", "restricted input body", "lease_token", "assignment"))
    assert "agent_job_id" not in status(client, "editor", "second").json()["data"]


def test_admin_timestamps_preserve_first_claim_and_time_final_attempt(client, settings):
    assert submit(client, "contest", "timed").status_code == 202
    node = register(client)
    first = claim(client, node)[0]
    store = Store(settings)
    path = f"{PREFIX}/admin/stats"

    def read(list_name):
        return client.get(path, headers=ADMIN).json()["data"]["services"]["contest"][list_name][0]

    first_timing = read("active_jobs")
    assert first_timing["created_at"] <= first_timing["first_assigned_at"] == first_timing["assigned_at"]
    assert first_timing["judging_started_at"] is None
    with store.connect(write=True) as db:
        db.execute("UPDATE jobs SET lease_until=0 WHERE core_id=?", (first["judge_job_id"],))
    second = claim(client, node)[0]
    progress_path = f"{AGENT}/jobs/{second['judge_job_id']}/progress"
    for count in (0, 1):
        response = client.post(progress_path, json={
            "node_secret": NODE_SECRET, "lease_token": second["lease_token"], "status": "judging",
            "progress_current": count, "progress_total": 1,
        })
        assert response.status_code == 200
        if count == 0:
            judging_started = read("active_jobs")["judging_started_at"]
    assert final(client, second).status_code == 200
    result = read("recent_jobs")
    assert result["attempts"] == 2
    assert result["first_assigned_at"] == first_timing["first_assigned_at"] < result["assigned_at"]
    assert result["assigned_at"] <= result["judging_started_at"] == judging_started <= result["finished_at"]
    service_job = status(client, "contest", "timed").json()["data"]
    assert not {"first_assigned_at", "assigned_at", "judging_started_at"} & service_job.keys()


def test_timing_migration_leaves_older_records_unknown(client, settings):
    assert submit(client, "editor", "old").status_code == 202
    node = register(client)
    old = claim(client, node)[0]
    assert final(client, old).status_code == 200
    store = Store(settings)
    with store.connect(write=True) as db:
        for column in ("first_assigned_at", "assigned_at", "judging_started_at"):
            db.execute(f"ALTER TABLE jobs DROP COLUMN {column}")
    store.initialize()
    store.initialize()
    recent = client.get(f"{PREFIX}/admin/stats", headers=ADMIN).json()["data"]["services"]["editor"]["recent_jobs"][0]
    assert recent["finished_at"] >= recent["created_at"]
    assert all(recent[key] is None for key in ("first_assigned_at", "assigned_at", "judging_started_at"))


def test_scoped_immutable_jobs_and_reserved_slots(client):
    assert client.get("/health").status_code == 200
    assert submit(client, "editor", "same", assignment("editor")).status_code == 202
    assert submit(client, "problems", "same", assignment("problems")).status_code == 202
    assert submit(client, "problems", "other", assignment("background"), queue="bulk").status_code == 202
    assert submit(client, "editor", "same", assignment("editor")).status_code == 202
    assert submit(client, "editor", "same", assignment("modified")).status_code == 409
    unauthorized = client.get(f"{PREFIX}/editor/jobs/same", headers=headers("problems"))
    assert unauthorized.status_code == 401
    assert status(client, "contest", "same").status_code == 404
    invalid = assignment()
    invalid["bundle_url"] = "http://127.0.0.1/private"
    assert submit(client, "editor", "invalid", invalid).status_code == 422

    node = register(client)
    claimed = claim(client, node)
    assert [item["submission"]["source_code"] for item in claimed] == ["print('problems')", "print('editor')"]
    assert claim(client, node) == []
    assert submit(client, "contest", "same", assignment("contest")).status_code == 202
    [urgent] = claim(client, node)
    assert urgent["submission"]["source_code"] == "print('contest')"
    assert final(client, urgent).status_code == 200
    assert final(client, urgent).status_code == 200
    assert final(client, urgent, runtime_ms=4).status_code == 409
    assert status(client, "contest", "same").json()["data"]["result"]["final_status"] == "accepted"
    assert client.get(f"{PREFIX}/admin/stats", headers=headers("contest")).status_code == 401
    summary = client.get(f"{PREFIX}/admin/stats", headers=ADMIN).json()["data"]
    assert summary["services"]["contest"]["completed"] == 1
    assert summary["services"]["editor"]["active"] == 1
    assert summary["nodes"][0]["online"] is True
    assert "source_code" not in str(summary)


def test_out_of_order_progress_and_obsolete_leases(client, settings):
    assert submit(client, "contest", "run").status_code == 202
    node = register(client)
    [job] = claim(client, node)
    credentials = {"node_secret": NODE_SECRET, "lease_token": job["lease_token"]}
    route = f"{AGENT}/jobs/{job['judge_job_id']}"
    progress = {**credentials, "status": "judging", "progress_current": 1, "progress_total": 2,
                "testcase_result": {"index": 1, "final_status": "accepted", "output_base64": "eWVz"}}
    assert client.post(route + "/progress", json=progress).status_code == 200
    response = client.post(route + "/progress", json={**credentials, "status": "preparing", "progress_current": 0})
    assert response.status_code == 200
    report = status(client, "contest", "run").json()["data"]
    assert report["status"] == "judging" and report["progress_current"] == 1
    assert report["testcase_results"] == [{"index": 1, "final_status": "accepted"}]

    with Store(settings).connect(write=True) as db:
        db.execute("UPDATE jobs SET lease_until=0 WHERE core_id=?", (job["judge_job_id"],))
    [retry] = claim(client, node)
    assert retry["judge_job_id"] == job["judge_job_id"] and retry["lease_token"] != job["lease_token"]
    assert client.post(route + "/lease:renew", json=credentials).status_code == 409
    assert final(client, job).status_code == 409
    cancel = client.delete(f"{PREFIX}/admin/contest/jobs/run", headers=ADMIN)
    assert cancel.json()["data"]["status"] == "cancelled"
    assert final(client, retry).status_code == 409


def test_artifact_ticket_and_editor_result_without_product_backend(client):
    contents = b"editor binary zip fixture"
    checksum = sha256(contents).hexdigest()
    upload_path = f"{PREFIX}/editor/artifacts/{checksum}"
    assert client.put(upload_path, headers=headers("editor"), content=b"wrong").status_code == 422
    assert client.head(upload_path, headers=headers("editor")).status_code == 404
    assert client.put(upload_path, headers=headers("editor"), content=contents).status_code == 200
    assert client.head(upload_path, headers=headers("editor")).status_code == 204
    assert client.head(upload_path, headers=headers("contest")).status_code == 401
    task = {**bundle_profile(), "task_type": "editor-execute-v1", "submission": {"submission_id": "prepare-1"}, "runtime": "runtime",
            "input_url": "artifact://" + checksum, "input_sha256": checksum}
    assert submit(client, "editor", "prepare-1", task).status_code == 202
    assert claim(client, register(client)) == []
    register(client, capabilities=["editor-execute-v1"])
    route = f"{PREFIX}/editor/capabilities"
    assert client.get(route, headers=headers("editor")).json()["data"]["online_nodes"] == 0
    node = register(client, capabilities=["editor-execute-v1", "editor-zoj-runtime-v1"])
    assert client.get(route, headers=headers("editor")).json()["data"]["online_nodes"] == 1
    [job] = claim(client, node)
    parsed = urlsplit(job["input_url"])
    assert parsed.netloc == "judge.test"
    attachment = parsed.path + "?" + parsed.query
    assert client.get(attachment).content == contents
    assert client.get(parsed.path + "?ticket=" + "0" * 64).status_code == 403
    assert status(client, "editor", "prepare-1").json()["data"]["status"] == "running"
    value = {"result": {"status": "ok", "stdout": "x" * 4096}}
    route = f"{AGENT}/editor-tasks/{job['judge_job_id']}/result"
    auth = {"X-Judge-Node-Secret": NODE_SECRET, "X-Judge-Lease": job["lease_token"]}
    assert client.post(route, headers=auth, json=value).status_code == 200
    assert client.post(route, headers=auth, json=value).status_code == 200
    assert client.get(attachment).status_code == 404
    report = status(client, "editor", "prepare-1").json()["data"]
    assert report["result_available"] and report["result"] is None and report["status"] == "completed"
    assert client.get(f"{PREFIX}/editor/jobs/prepare-1/result", headers=headers("editor")).json() == value


def test_queue_pause_persists_across_restart_and_keeps_other_queue_available(settings, admin_permissions):
    with TestClient(create_app(settings)) as first:
        assert submit(first, "contest", "contest-job", assignment("contest")).status_code == 202
        assert submit(first, "problems", "problems-job", assignment("problems")).status_code == 202
        pause = first.put(f"{PREFIX}/admin/queues/contest", headers=ADMIN, json={"paused": True})
        assert pause.status_code == 200 and pause.json()["data"]["paused"]
        node = register(first)
    with TestClient(create_app(settings)) as second:
        [job] = claim(second, node)
        assert job["submission"]["source_code"] == "print('problems')"
        assert second.put(f"{PREFIX}/admin/queues/contest", headers=ADMIN, json={"paused": False}).status_code == 200
        [job] = claim(second, node)
        assert job["submission"]["source_code"] == "print('contest')"


def test_node_drain_allows_current_lease_to_finish(client):
    node = register(client)
    assert submit(client, "contest", "live").status_code == 202
    [job] = claim(client, node)
    route = f"{PREFIX}/admin/nodes/{node}"
    assert client.put(route, headers=ADMIN, json={"enabled": False}).status_code == 200
    assert submit(client, "contest", "waiting").status_code == 202
    assert claim(client, node) == []
    assert final(client, job).status_code == 200
    assert client.get(f"{PREFIX}/admin/stats", headers=ADMIN).json()["data"]["nodes"][0]["enabled"] is False
    assert client.put(route, headers=ADMIN, json={"enabled": True}).status_code == 200
    assert len(claim(client, node)) == 1


def test_node_service_choices_filter_new_claims_and_keep_existing_lease(settings, admin_permissions):
    settings = settings.model_copy(update={"node_pools": {"runner": ["contest"]}})
    runtime = ["editor-execute-v1", "editor-zoj-runtime-v1"]
    with TestClient(create_app(settings)) as client:
        node = register(client, slots=2, capabilities=runtime)
        route = f"{PREFIX}/admin/nodes/{node}"

        def node_summary():
            return client.get(f"{PREFIX}/admin/stats", headers=ADMIN).json()["data"]["nodes"][0]

        editor_capabilities = f"{PREFIX}/editor/capabilities"
        assert node_summary()["services"] == ["contest"]
        assert client.get(editor_capabilities, headers=headers("editor")).json()["data"]["online_nodes"] == 0
        for invalid in ({}, {"services": ["contest", "contest"]}, {"services": ["unknown"]}):
            assert client.put(route, headers=ADMIN, json=invalid).status_code == 422
        assert client.put(route, headers=headers("editor"), json={"services": []}).status_code == 401
        assert node_summary()["services"] == ["contest"]

        assert submit(client, "contest", "current").status_code == 202
        assert submit(client, "editor", "next").status_code == 202
        [job] = claim(client, node)
        assert status(client, "contest", "current").json()["data"]["status"] == "preparing"
        result = client.put(route, headers=ADMIN, json={"services": []})
        assert result.json()["data"] == {"id": node, "enabled": True, "services": []}
        draining = node_summary()
        assert draining["online"] and draining["active"] == 1
        assert claim(client, node) == []
        renew = client.post(f"{AGENT}/jobs/{job['judge_job_id']}/lease:renew", json={
            "node_secret": NODE_SECRET, "lease_token": job["lease_token"],
        })
        assert renew.status_code == 200
        assert final(client, job).status_code == 200

        result = client.put(route, headers=ADMIN, json={"services": ["editor"]})
        assert result.json()["data"]["services"] == ["editor"]
        assert client.get(editor_capabilities, headers=headers("editor")).json()["data"]["online_nodes"] == 1
        assert submit(client, "editor", "next2").status_code == 202
        assert submit(client, "contest", "unassigned").status_code == 202
        # Removing Contest also removes this node's Contest reservation.
        assert len(claim(client, node)) == 2
        assert status(client, "contest", "unassigned").json()["data"]["status"] == "waiting"


def test_node_service_override_survives_reregistration_restart_and_enabled_changes(settings, admin_permissions):
    with TestClient(create_app(settings)) as first:
        node = register(first)
        route = f"{PREFIX}/admin/nodes/{node}"
        result = first.put(route, headers=ADMIN, json={"enabled": False, "services": ["problems"]})
        assert result.json()["data"] == {"id": node, "enabled": False, "services": ["problems"]}

    updated_defaults = settings.model_copy(update={"node_pools": {"runner": ["contest"]}})
    with TestClient(create_app(updated_defaults)) as second:
        assert register(second) == node
        current = second.get(f"{PREFIX}/admin/stats", headers=ADMIN).json()["data"]["nodes"][0]
        assert current["enabled"] is False
        assert current["services"] == ["problems"]
        assert submit(second, "problems", "node-assigned").status_code == 202
        assert claim(second, node) == []
        result = second.put(route, headers=ADMIN, json={"enabled": True})
        assert result.json()["data"] == {"id": node, "enabled": True, "services": ["problems"]}
        assert len(claim(second, node)) == 1


def test_existing_node_table_migrates_with_service_defaults(settings, admin_permissions):
    with TestClient(create_app(settings)) as first:
        node = register(first)
    with Store(settings).connect(write=True) as db:
        db.execute("ALTER TABLE nodes DROP COLUMN services_override")

    updated_defaults = settings.model_copy(update={"node_pools": {"runner": ["editor"]}})
    with TestClient(create_app(updated_defaults)) as second:
        current = second.get(f"{PREFIX}/admin/stats", headers=ADMIN).json()["data"]["nodes"][0]
        assert current["id"] == node and current["services"] == ["editor"]
        assert current["enabled"] is True


def test_runtime_catalog_rejects_missing_or_tampered_native_assignment(client):
    valid = assignment()
    for field in ('catalog_id', 'catalog_digest', 'runtime_profile_id'):
        missing = {key: value for key, value in valid.items() if key != field}
        response = submit(client, 'contest', 'missing-' + field, missing)
        assert response.status_code == 422
        tampered = {**valid, field: 'unsupported-profile'}
        assert submit(client, 'contest', 'wrong-' + field, tampered).status_code == 422
    wrong_language = {**valid, 'submission': {**valid['submission'], 'language': 'cpp23'}}
    assert submit(client, 'contest', 'profile-language-mismatch', wrong_language).status_code == 422


def test_legacy_node_cannot_claim_current_catalog_job(client):
    response = client.post(AGENT + '/nodes/register', json={
        'node_name': 'runner', 'node_secret': NODE_SECRET, 'total_slots': 1,
        'agent_version': 'legacy', 'execution_capabilities': [], 'execution_revision': 'old',
    })
    assert response.status_code == 200
    node = response.json()['data']['judge_node_id']
    assert submit(client, 'contest', 'new-pinned-job').status_code == 202
    assert claim(client, node) == []
    assert status(client, 'contest', 'new-pinned-job').json()['data']['status'] == 'waiting'


def test_claim_filters_profiles_atomically_and_retains_execution_identity(client, settings):
    node = register(client, slots=2)
    with Store(settings).connect(write=True) as db:
        db.execute('UPDATE nodes SET runtime_profile_ids=? WHERE id=?',
                   (__import__('json').dumps([runtime_profile_id('cpp23')]), node))
    assert submit(client, 'contest', 'python-not-supported').status_code == 202
    cpp = assignment()
    cpp.update(assignment_profile('cpp23'))
    cpp['submission'] = {**cpp['submission'], 'language': 'cpp23', 'source_code': 'int main(){}'}
    assert submit(client, 'contest', 'cpp-supported', cpp).status_code == 202
    [job] = claim(client, node)
    assert job['submission']['language'] == 'cpp23'
    assert job['catalog_digest'] == CATALOG_DIGEST
    assert final(client, job).status_code == 200
    completed = status(client, 'contest', 'cpp-supported').json()['data']
    assert completed['catalog_id'] == CATALOG_ID
    assert completed['catalog_digest'] == CATALOG_DIGEST
    assert completed['runtime_profile_id'] == runtime_profile_id('cpp23')
    with Store(settings).connect() as db:
        saved = db.execute('SELECT assignment,catalog_digest,runtime_profile_id FROM jobs WHERE id=?',
                           ('cpp-supported',)).fetchone()
        assert saved['assignment'] == '{}'
        assert saved['catalog_digest'] == CATALOG_DIGEST
        assert saved['runtime_profile_id'] == runtime_profile_id('cpp23')


def test_matching_short_capability_never_bypasses_full_digest(client, settings):
    node = register(client)
    assert submit(client, 'contest', 'full-digest-required').status_code == 202
    with Store(settings).connect(write=True) as db:
        db.execute('UPDATE nodes SET catalog_digest=? WHERE id=?', ('0' * 64, node))
    assert claim(client, node) == []


@pytest.mark.parametrize('language', list(PROFILES))
def test_every_active_profile_can_be_admitted_claimed_and_traced(client, language):
    node=register(client,slots=1)
    payload=assignment()
    payload.update(assignment_profile(language))
    payload['submission']['language']=language
    assert submit(client,'contest','profile-roundtrip',payload).status_code==202
    [job]=claim(client,node,count=1)
    assert job['runtime_profile_id']==runtime_profile_id(language)
    assert job['catalog_digest']==CATALOG_DIGEST
    assert final(client,job).status_code==200
    completed=status(client,'contest','profile-roundtrip').json()['data']
    assert completed['runtime_profile_id']==runtime_profile_id(language)
    assert completed['catalog_digest']==CATALOG_DIGEST


def test_legacy_nodes_never_inflate_catalog_capability_counts(client):
    response=client.post(AGENT+'/nodes/register',json={
        'node_name':'runner','node_secret':NODE_SECRET,'total_slots':2,
        'execution_capabilities':['editor-execute-v1','editor-zoj-runtime-v1',
                                  'editor-judge-full-v1','editor-reference-output-v1','zoj-judge-subtasks-v1'],
        'execution_revision':'old-unpinned-image'})
    assert response.status_code==200
    data=client.get(PREFIX+'/editor/capabilities',headers=headers('editor')).json()['data']
    assert all(data[key]==0 for key in ('online_nodes','full_suite_online_nodes','subtask_online_nodes','reference_output_online_nodes'))
    assert data['catalog_digest']==CATALOG_DIGEST and data['runtime_profile_ids']==[]


@pytest.mark.parametrize("service", list(KEYS))
@pytest.mark.parametrize("offset", [-1, 0, 1])
@pytest.mark.parametrize("multibyte", [False, True])
def test_json_source_byte_boundary_matches_snapshot_limit(client, service, offset, multibyte):
    size = MAX_SOURCE + offset
    if multibyte:
        # A short character count must not bypass the executable byte budget.
        count, padding = divmod(size - 1, len("가".encode("utf-8")))
        source = "#" + "가" * count + " " * padding
    else:
        source = "#" + "a" * (size - 1)
    assert len(source.encode("utf-8")) == size
    payload = assignment()
    payload["submission"]["source_code"] = source
    result = submit(client, service, "source-byte-boundary", payload)
    if offset <= 0:
        assert result.status_code == 202, result.text
        saved = status(client, service, "source-byte-boundary")
        assert saved.status_code == 200
    else:
        assert result.status_code == 413, result.text
        assert result.json()["error"]["code"] == "source_too_large"
        assert status(client, service, "source-byte-boundary").status_code == 404


@pytest.mark.parametrize("service", list(KEYS))
def test_invalid_utf8_source_rejected_before_queue_insert(client, service):
    import json

    payload = assignment()
    payload["submission"]["source_code"] = "\ud800"
    result = client.post(
        f"{PREFIX}/{service}/jobs",
        headers={**headers(service), "Content-Type": "application/json"},
        # Preserve the malformed Unicode escape through the HTTP decoder.
        content=json.dumps({"id": "bad-source-unicode", "assignment": payload}, ensure_ascii=True),
    )
    assert result.status_code == 422, result.text
    assert result.json()["error"]["code"] == "invalid_source_encoding"
    assert status(client, service, "bad-source-unicode").status_code == 404


def test_admin_history_keeps_active_pins_and_all_pages(client, settings, admin_permissions):
    url = f"{PREFIX}/admin/history"
    node = register(client)
    assert submit(client, "editor", "running").status_code == 202
    [running] = claim(client, node, 1)
    with Store(settings).connect(write=True) as db:
        db.executemany("""INSERT INTO jobs(core_id,service,id,fingerprint,assignment,capabilities,
                       queue,kind,status,created_at,updated_at) VALUES(?,? ,?,'','{}','[]','normal',?,?,1,1)""",
                       [(uuid4().hex, "editor" if n % 2 else "problems", f"past-{n}",
                         "judge-disk-bundle-v1" if n % 2 else "judge-checker-build-v1",
                         ["completed", "failed", "cancelled", "waiting"][n % 4]) for n in range(125)])
    first = client.get(url, headers=ADMIN).json()["data"]
    assert len(first["items"]) == 100 and first["items"][0]["id"] == "running"
    assert first["items"][1]["kind_label"] == "검사기 사전 컴파일"
    assert first["items"][2]["kind_label"] == "번들 사전 다운로드"
    assert final(client, running, final_status="time_limit_exceeded", runtime_ms=8201, memory_kb=1700,
                 failed_testcase_order=1, compile_message="secret" * 500, testcase_results=[
                     {"index": 1, "final_status": "time_limit_exceeded", "output_base64": "secret",
                      "cpu_runtime_ms": 8201, "attempts": 2, "judge_message": "secret"}]).status_code == 200
    second = client.get(url, headers=ADMIN, params={"cursor": first["next_cursor"]}).json()["data"]
    assert not second["next_cursor"] and len(second["items"]) == 26
    assert len({job["id"] for job in first["items"] + second["items"]}) == 126
    for params in ({"q": "runn"}, {"node_id": node}, {"job_id": running["judge_job_id"]}):
        response = client.get(url, headers=ADMIN, params=params)
        assert "secret" not in response.text and "source_code" not in response.text
        [row] = response.json()["data"]["items"]
        assert row["verdict"] == "time_limit_exceeded" and row["progress_total"] == 1
        assert row["verdict_counts"] == {"time_limit_exceeded": 1}
        if "job_id" in params:
            assert row["cases"][0]["attempts"] == 2
        else:
            assert "cases" not in row
    filtered = client.get(url, headers=ADMIN, params={"view":"failed", "service":"editor"}).json()["data"]
    assert len(filtered["items"]) == 31
    for kind, count in (("judge", 1), ("tools", 0), ("checker", 63), ("bundle", 62)):
        page = client.get(url, headers=ADMIN, params={"kind":kind}).json()["data"]
        assert len(page["items"]) == count
        assert all("execution_revision" not in job for job in page["items"])
    admin_permissions.remove("judge.queue.view")
    assert client.get(url, headers=ADMIN).status_code == 403


def test_admin_history_tool_summary():
    from zoj_judge.history import describe, project
    info = project({"items":[{"tool_kind": k, "result":{"status":"ok","wall_ms":12, "stderr":"private"}}
                             for k in ("checker", "validator")]}, False)
    assert describe({"kind":"editor-tool-batch-v1", **info}) == "출력 검사 · 입력 검증"
    assert "private" not in str(info)


def test_history_sanitizes_judge_and_checker_diagnostics():
    from zoj_judge.diagnostics import classify
    from zoj_judge.history import project

    assert classify("checker compile failed: /secret.cpp") == {"code": "checker_compile_failed"}
    assert classify("secret arbitrary text") == {"code": "unclassified"}
    assert classify("judge_lease_exhausted")["code"] == "judge_lease_exhausted"
    issue = project({"final_status": "system_error",
                     "judge_message": "checker failed on testcase 2 (exit 3): secret"}, True)
    assert issue["issue"] == {"code": "checker_exit", "source": "result", "exit_code": 3}
    assert "secret" not in str(issue)


def test_progress_points_are_sampled_and_visible_only_in_admin_detail(client, settings):
    assert submit(client, "contest", "timeline").status_code == 202
    node = register(client)
    [job] = claim(client, node)
    uid = job["judge_job_id"]
    route = f"{AGENT}/jobs/{uid}/progress"
    def report(state, count, phase=None):
        response = client.post(route, json={
            "node_secret": NODE_SECRET, "lease_token": job["lease_token"],
            "status": state, "progress_current": count, "progress_total": 10, "progress_phase": phase,
        })
        assert response.status_code == 200
    def detail():
        return client.get(f"{PREFIX}/admin/history", params={"job_id": uid}, headers=ADMIN).json()["data"]["items"][0]
    report("preparing", 0)
    report("judging", 0)
    for n in (1, 2, 3, 3, 2):
        report("judging", n)
    report("judging", 3, "tle_confirmation")
    report("judging", 10)
    points = detail()["progress_points"]
    assert [(x["phase"], x["current"]) for x in points] == [
        ("preparing", 0), ("judging", 0), ("judging", 3), ("tle_confirmation", 3), ("judging", 10)]
    assert all(x["attempt"] == 1 and x["total"] == 10 for x in points)
    assert points[1]["received_at"] == detail()["judging_started_at"]
    assert "progress_points" not in status(client, "contest", "timeline").json()["data"]
    assert "progress_points" not in client.get(f"{PREFIX}/admin/history", headers=ADMIN).json()["data"]["items"][0]
    assert final(client, job).status_code == 200
    assert detail()["progress_points"] == points
    with Store(settings).connect(write=True) as db:
        db.execute("DELETE FROM jobs WHERE core_id=?", (uid,))
        assert not db.execute("SELECT 1 FROM judge_progress_points").fetchone()


def test_progress_points_keep_retries_separate_and_bound_storage(client, settings):
    from types import SimpleNamespace
    from zoj_judge import progress_history
    assert submit(client, "problems", "long-job").status_code == 202
    with Store(settings).connect(write=True) as db:
        uid = db.execute("SELECT core_id FROM jobs WHERE id='long-job'").fetchone()[0]
        job = dict(core_id=uid, attempts=1, assigned_at=100, status="judging", current=0)
        report = SimpleNamespace(status="judging", progress_total=500, progress_phase=None)
        for n in range(501):
            report.progress_current = n
            progress_history.record(db, job, report, 100 + n*1.01)
        report.progress_current = 0
        progress_history.record(db, dict(job, attempts=2, assigned_at=700), report, 701)
        points = progress_history.read(db, uid)
        assert 2 < len(points) <= progress_history.MAX_POINTS + 1
        assert points[0]["current"] == 0 and points[-2]["current"] == 500
        assert points[-1]["attempt"] == 2 and points[-1]["current"] == 0


def test_icpc_problem_failure_records_actual_prefix_not_stale_progress(client):
    value = assignment()
    value.update(scoring_mode="icpc", collect_all_results=False)
    value["testcases"] = [dict(value["testcases"][0], display_order=i) for i in range(11, 21)]
    assert submit(client, "problems", "early-stop", value).status_code == 202
    node = register(client)
    [job] = claim(client, node)
    uid = job["judge_job_id"]
    assert client.post(f"{AGENT}/jobs/{uid}/progress", json={
        "node_secret": NODE_SECRET, "lease_token": job["lease_token"],
        "status": "judging", "progress_current": 1, "progress_total": 10,
    }).status_code == 200
    assert final(client, job, final_status="memory_limit_exceeded",
                 failed_testcase_order=14, memory_kb=294912).status_code == 200
    receipt = status(client, "problems", "early-stop").json()["data"]
    assert (receipt["progress_current"], receipt["progress_total"]) == (4, 10)
    detail = client.get(f"{PREFIX}/admin/history", params={"job_id": uid}, headers=ADMIN).json()["data"]["items"][0]
    assert (detail["progress_current"], detail["progress_total"]) == (4, 10)
    assert detail["failed_testcase_order"] == 14


def test_performance_only_in_admin_detail_and_scoped_to_job(client, settings):
    from zoj_judge.main import JudgePerformance
    assert submit(client, "contest", "costs").status_code == 202
    [job] = claim(client, register(client))
    uid = job["judge_job_id"]
    values = dict.fromkeys(JudgePerformance.model_fields, 1)
    values.update(lanes=[[2, 1, 3]], spans=[[2, 1, 2, 30, 3]])
    for override in ({"cpu_ms": -1}, {"raw": "private"}, {"spans": values["spans"] * 193}):
        assert final(client, job, performance={**values, **override}).status_code == 422
    for _ in range(2):
        assert final(client, job, performance=values).status_code == 200
    page = f"{PREFIX}/admin/history"
    assert client.get(page, params={"job_id":uid}, headers=ADMIN).json()["data"]["items"][0]["performance"] == values
    assert "performance" not in client.get(page, headers=ADMIN).json()["data"]["items"][0]
    with Store(settings).connect(write=True) as db:
        assert "performance" not in db.execute("SELECT result FROM jobs WHERE core_id=?", (uid,)).fetchone()[0]
        db.execute("DELETE FROM jobs WHERE core_id=?", (uid,))
        assert not db.execute("SELECT 1 FROM judge_performance").fetchone()


def test_private_inspection_is_separate_from_public_result_and_log(client, admin_permissions):
    import base64
    node = register(client)
    ref = str(uuid4())
    job = assignment()
    job["submission"]["submission_kind"] = "participant"
    job["testcases"][0].update(testcase_id="original", input_sha256="a"*64, output_sha256="b"*64)
    job["testcases"].append({"display_order":2,"input_text":"1","output_text":"2"})
    result = submit(client, "contest", "original", job, reference_headers={"X-ZOJ-Source-Job-Id":ref})
    assert result.status_code == 202, result.text
    active, = claim(client, node)
    assert active["operator_capture"] is True
    uid = active["judge_job_id"]
    raw = b" private data\n"*150
    trace = {"index":1, "verdict":"time_limit_exceeded","attempts":2,"timeout_origin":"wall",
             "wall_runtime_ms":2100, "runtime_ms":42, "memory_kb":32, "detail":"diagnostic",
             "out":{"size":len(raw), "data":base64.b64encode(raw).decode()}}
    response = final(
        client, active, final_status="time_limit_exceeded", failed_testcase_order=1,
        testcase_results=[
            {"index": 2, "final_status": "wrong_answer"},
            {"index": 1, "final_status": "time_limit_exceeded"},
        ],
        operator_cases=[{**trace, "index": 2, "verdict": "wrong_answer"}, trace],
    )
    assert response.status_code==200, response.text
    url = f"{PREFIX}/admin/history/{uid}/inspection"
    assert client.get(url, headers=ADMIN).status_code == 403
    for response in [status(client,"contest","original"),client.get(f"{PREFIX}/admin/history?job_id={uid}",headers=ADMIN)]:
        assert response.status_code == 200
        assert "operator_cases" not in response.text and "diagnostic" not in response.text
        assert trace["out"]["data"] not in response.text
    admin_permissions.add("judge.inspection.view")
    response = client.get(url, headers=ADMIN)
    assert response.status_code == 200 and "no-store" in response.headers["cache-control"]
    data = response.json()["data"]
    assert data["reference"] == ref and data["case_ref"]["testcase_id"] == "original"
    assert data["actual"]["text"] == raw.decode() and data["timeout_origin"] == "wall"
    assert data["cases"][0]["wall_runtime_ms"] == 2100 and len(data["cases"]) == 1
    assert client.get(url+"?case_index=2", headers=ADMIN).status_code == 404
    assert client.get(url+"?case_index=3", headers=ADMIN).status_code==404
    admin_permissions.remove("judge.queue.view")
    assert client.get(url, headers=ADMIN).status_code==403


@pytest.mark.parametrize("verdict", ["accepted", "compile_error", "wrong_answer"])
def test_inspection_only_returns_failed_cases_even_from_detached_results(client, admin_permissions, verdict):
    admin_permissions.add("judge.inspection.view")
    node = register(client)
    job = assignment()
    job["submission"]["submission_kind"] = "participant"
    job.update(scoring_mode="ioi", collect_all_results=True)
    job["testcases"] = [{"display_order":i, "input_text":"", "output_text":"", "testcase_id":str(i)}
                        for i in (1, 2, 3)]
    assert submit(client, "contest", "subset", job).status_code == 202
    active, = claim(client, node)
    uid = active["judge_job_id"]
    values = {"final_status":verdict}
    if verdict=="wrong_answer":
        values.update(failed_testcase_order=2, testcase_results=[
            {"index":1, "final_status":"accepted"},
            {"index":2, "final_status":"wrong_answer", "judge_message":"wrong\n[input]\n1\n[expected]\n3\n[actual]\n2"},
            {"index":3, "final_status":"time_limit_exceeded", "judge_message":"T"*1600},
        ])
    if verdict=="compile_error":
        values.update(compile_message="compiler error",judge_message="compiler error")
    response = final(client, active, **values)
    assert response.status_code == 200, response.text
    url = f"{PREFIX}/admin/history/{uid}/inspection"
    data = client.get(url, headers=ADMIN).json()["data"]
    assert client.get(url+"?case_index=1", headers=ADMIN).status_code == 404
    if verdict=="wrong_answer":
        assert [case["index"] for case in data["cases"]]==[2,3]
        assert data["selected"]==2 and data["excerpts"]["actual"]["text"]=="2"
        assert client.get(url+"?case_index=3", headers=ADMIN).json()["data"]["case_ref"]["testcase_id"]=="3"
    else:
        assert not data["cases"] and data["selected"] is None and data["actual"] is None
        if verdict=="compile_error":
            assert not data["detail"] and data["compile_message"] == "compiler error"


def test_contest_progress_history_is_scoped_to_service_reference_and_latest_attempt(client, settings):
    ref = str(uuid4())
    path = f"{PREFIX}/contest/progress-history/{ref}"
    assert client.get(path, headers=headers("problems")).status_code == 401
    assert client.get(path, headers=headers("contest")).status_code == 404
    data = assignment()
    data["scoring_mode"] = "icpc"
    data["testcases"] = [dict(data["testcases"][0], display_order=i) for i in (10, 20, 30)]
    assert submit(client, "contest", "progress", data,
                  reference_headers={"X-ZOJ-Source-Job-Id": ref}).status_code == 202
    job, = claim(client, register(client))
    uid = job["judge_job_id"]
    with Store(settings).connect(write=True) as db:
        db.execute("INSERT INTO judge_progress_points VALUES (?,0,0,1,2,'judging',3,3)", (uid,))
    for state, n in (("preparing", 0), ("judging", 0), ("judging", 1)):
        assert client.post(f"{AGENT}/jobs/{uid}/progress", json={
            "node_secret": NODE_SECRET, "lease_token": job["lease_token"],
            "status": state, "progress_current": n, "progress_total": 3,
        }).status_code == 200
    live = client.get(path, headers=headers("contest")).json()["data"]
    assert live["finished_at"] is None and live["current"] == 1
    assert final(client, job, final_status="wrong_answer", failed_testcase_order=20,
                 judge_message="hidden output").status_code == 200
    response = client.get(path, headers=headers("contest"))
    assert "no-store" in response.headers["cache-control"]
    view = response.json()["data"]
    assert set(view) == {"preparing_at", "judging_at", "finished_at", "current", "total", "points"}
    assert view["preparing_at"] <= view["judging_at"] <= view["finished_at"]
    assert (view["current"], view["total"]) == (2, 3)
    assert all(set(p) == {"at", "current"} for p in view["points"])
    assert [p["current"] for p in view["points"]] == [0, 1]

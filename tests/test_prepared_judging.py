"""Checker packages and large disk bundles cross all service boundaries."""
import base64
import hashlib
import io
import json
from pathlib import Path
import zipfile

import pytest
import zstandard as zstd
from fastapi.testclient import TestClient
from zoj_judge.main import create_app
from zoj_judge.prepared import Prepared
from zoj_judge.store import Store
from zoj_judge.settings import Settings
from zoj_judge_formats.catalog import assignment_profile, runtime_profile_id
from zoj_judge_formats.prepared import CHECKER_PROTOCOL, BUNDLE_PROTOCOL, CHECKER_FORMAT, canonical, checker_spec, identity
from test_shared_judge import PREFIX, AGENT, KEYS, NODE_SECRET, headers, register, claim, submit, final


@pytest.fixture
def prepared(tmp_path, monkeypatch):
    settings=Settings(database_path=tmp_path/'judge.db',artifact_dir=tmp_path/'files',
        public_origin='http://judge.test',client_secrets=KEYS,node_secrets={'runner':NODE_SECRET},
        prepared_artifacts_enabled=True,admin_secret="a"*32)
    pump=Prepared.pump
    monkeypatch.setattr(Prepared,'pump',lambda self:None)
    with TestClient(create_app(settings))as client:
        yield client,Store(settings),lambda:pump(Store(settings).prepared)


def blob(client, service, content):
    sha=hashlib.sha256(content).hexdigest()
    response=client.put(f'{PREFIX}/{service}/artifacts/{sha}',headers=headers(service),content=content)
    assert response.status_code==200,response.text
    return sha


def payload(client, service, data=b'hello\n'):
    sha=blob(client,service,b'int main(){return 0;}')
    test=blob(client,service,data)
    return {**assignment_profile('cpp17'),
        'submission':{'submission_id':'sample','language':'cpp17','source_code':'int main(){}'},
        'testcases':[{'display_order':1,'input_url':'artifact://'+test,'output_url':'artifact://'+test}],
        'package_files':[{'role':'checker','original_filename':'checker.cpp','sha256':sha,
            'url':'artifact://'+sha,'source_language':'cpp17','runtime_profile_id':runtime_profile_id('cpp17')}]}


def result_archive(value):
    spec=checker_spec(value);content=b'compiled-binary'
    manifest={'format':CHECKER_FORMAT,'key':identity(spec),'spec':spec,'source_name':spec['source_name'],'entrypoint':'checker',
        'files':[{'path':'checker','sha256':hashlib.sha256(content).hexdigest(),'size':len(content),'executable':True}]}
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,'w')as out:
        out.writestr('manifest.json',canonical(manifest));out.writestr('files/checker',content)
    return stream.getvalue()


def complete(client,build,archive):
    return client.post(f"{AGENT}/checker-builds/{build['judge_job_id']}/result",content=archive,headers={
        'X-Judge-Node-Credential':base64.urlsafe_b64encode(NODE_SECRET.encode()).decode(),
        'X-Judge-Lease':build['lease_token'],'Content-Type':'application/zip'})


def test_three_services_build_once_and_receive_20mib_disk_bundles(prepared):
    client,store,pump=prepared
    values={service:payload(client,service,b'x'*(20*1024**2))for service in KEYS}
    for service,value in values.items():assert submit(client,service,'normal',value).status_code==202
    node=register(client,slots=8,capabilities=[CHECKER_PROTOCOL,BUNDLE_PROTOCOL])
    [build]=claim(client,node)
    assert build['task_type']==CHECKER_PROTOCOL
    report = result_archive(values['contest'])
    assert complete(client,build,report).status_code==200
    # Repeating an identical report is safe; a changed lease cannot overwrite it.
    assert complete(client,build,report).status_code==200
    assert complete(client,{**build,'lease_token':'wrong'},result_archive(values['contest'])).status_code==409
    for _ in KEYS:pump()
    jobs=claim(client,node)
    assert len([j for j in jobs if not j.get('task_type')])==3
    for job in jobs:
        assert job['disk_bundle']['size']>20*1024**2
        if not job.get('task_type'):assert job['compiled_checker']['key']==build['checker_build_key']
    with store.connect()as db:
        assert db.execute('SELECT COUNT(*) FROM prepared_checkers').fetchone()[0]==1
        assert db.execute("SELECT COUNT(*) FROM prepared_bundles WHERE state='ready'").fetchone()[0]==3


def test_failed_build_does_not_turn_participant_result_into_system_error(prepared):
    client,store,pump=prepared;value=payload(client,'contest')
    assert submit(client,'contest','normal',value).status_code==202
    node=register(client,slots=1,capabilities=[CHECKER_PROTOCOL,BUNDLE_PROTOCOL]);[build]=claim(client,node)
    response=client.post(f"{AGENT}/checker-builds/{build['judge_job_id']}/result",json={'error':'invalid source'},headers={
        'X-Judge-Node-Credential':base64.urlsafe_b64encode(NODE_SECRET.encode()).decode(),'X-Judge-Lease':build['lease_token']})
    assert response.status_code==200,response.text
    pump();[normal]=claim(client,node,count=1)
    assert not normal.get('task_type') and 'compiled_checker'not in normal
    assert normal['disk_bundle']
    assert final(client,normal).status_code==200
    from zoj_judge.history import history
    [row] = history(store, job_id=normal["judge_job_id"])["items"]
    assert row["cache_timing"]["outcome"] == "failed"
    assert row["cache_timing"]["finished_at"] <= row["first_assigned_at"]


def test_reject_injected_compiled_binary_and_unsafe_archive(prepared):
    client,store,pump=prepared;value=payload(client,'contest')
    assert submit(client,'contest','injected',{**value,'compiled_checker':{'url':'artifact://'+'a'*64}}).status_code==422
    assert submit(client,'contest','normal',value).status_code==202
    node=register(client,capabilities=[CHECKER_PROTOCOL,BUNDLE_PROTOCOL]);[build]=claim(client,node)
    bad=io.BytesIO()
    with zipfile.ZipFile(bad,'w')as out:out.writestr('../checker','bad')
    assert complete(client,build,bad.getvalue()).status_code==422
    assert complete(client,build,result_archive(value)).status_code==200
    changed=payload(client,'contest');changed['package_files'][0]['source_language']='cpp23'
    changed['package_files'][0]['runtime_profile_id']=runtime_profile_id('cpp23')
    assert identity(checker_spec(changed))!=build['checker_build_key']


def test_reusable_archive_eviction_never_removes_active_job_files(prepared):
    client,store,pump=prepared;value=payload(client,'contest')
    store.prepared.warm('contest',value)
    node=register(client,capabilities=[CHECKER_PROTOCOL]);[build]=claim(client,node)
    assert complete(client,build,result_archive(value)).status_code==200
    pump()
    status=store.prepared.warm('contest',value)
    with store.connect()as db:row=db.execute('SELECT * FROM prepared_bundles').fetchone();sha=row['hash']
    store.settings.prepared_cache_bytes=row['size']+1024
    assert submit(client,'contest','normal',value).status_code==202
    with pytest.raises(ValueError,match='busy'):store.prepared.reserve(2048)
    assert store.artifact_path('contest',sha).is_file()
    with store.connect(write=True)as db:db.execute("UPDATE jobs SET status='cancelled' WHERE id='normal'")
    store.prepared.reserve(2048)
    assert not store.artifact_path('contest',sha).exists()
    assert store.prepared.status('contest',status['key'])['state']=='evicted'
    assert store.prepared.warm('contest',value)['state']=='pending'


def test_problem_package_validation_prewarms_checker_without_decoding_tests(prepared):
    from test_problem_package_workload import package
    client,store,pump=prepared
    response=client.post(PREFIX+'/problems/package/validate',headers=headers('problems'),content=package(20*1024**2).getvalue())
    assert response.status_code==200,response.text
    assert response.json()['data']['judge']['testcases'][0]['index']==1
    node=register(client,capabilities=[CHECKER_PROTOCOL,BUNDLE_PROTOCOL]);[build]=claim(client,node)
    assert build['task_type']==CHECKER_PROTOCOL
    assert len(build['package_files'])==1
    assert build['submission']['source_code']==''
    with store.connect()as db:
        assert db.execute("SELECT COUNT(*) FROM artifacts WHERE service='problems'").fetchone()[0]==3


def test_explicit_warm_retries_failed_checker_and_replaces_source_only_bundle(prepared):
    client,store,pump=prepared;value=payload(client,'contest')
    first=store.prepared.warm('contest',value)
    node=register(client,capabilities=[CHECKER_PROTOCOL]);[build]=claim(client,node)
    auth={'X-Judge-Node-Credential':base64.urlsafe_b64encode(NODE_SECRET.encode()).decode(),'X-Judge-Lease':build['lease_token']}
    assert client.post(f"{AGENT}/checker-builds/{build['judge_job_id']}/result",json={'error':'temporary compiler failure'},headers=auth).status_code==200
    pump()
    assert store.prepared.status('contest',first['key'])['state']=='ready'
    retried=store.prepared.warm('contest',value)
    assert retried['checker_state']=='pending'and retried['state']=='pending'
    [second]=claim(client,node)
    assert second['judge_job_id']!=build['judge_job_id']
    assert complete(client,second,result_archive(value)).status_code==200
    pump()
    assert submit(client,'contest','retried',value).status_code==202
    [normal]=claim(client,node,count=1)
    with store.connect()as db:
        archive=db.execute('SELECT hash FROM prepared_bundles WHERE service=? AND key=?',('contest',first['key'])).fetchone()[0]
    with zipfile.ZipFile(store.artifact_path('contest',archive))as archive:
        manifest=json.loads(archive.read('manifest.json'))
    assert normal['compiled_checker']['sha256']in manifest['files']


def test_regenerated_unchanged_bundle_preserves_node_cache_identity(prepared,monkeypatch):
    client,store,pump=prepared;value=payload(client,'contest')
    status=store.prepared.warm('contest',value)
    node=register(client,capabilities=[CHECKER_PROTOCOL]);[build]=claim(client,node)
    assert complete(client,build,result_archive(value)).status_code==200
    pump()
    with store.connect()as db:row=db.execute('SELECT * FROM prepared_bundles').fetchone()
    first=row['hash'];store.settings.prepared_cache_bytes=row['size']+1024
    store.prepared.reserve(2048)
    store.settings.prepared_cache_bytes=4*1024**3
    monkeypatch.setattr(zipfile.time,'localtime',lambda *args:(2030,1,2,3,4,6,2,2,-1))
    assert store.prepared.warm('contest',value)['state']=='pending'
    pump()
    with store.connect()as db:second=db.execute('SELECT hash FROM prepared_bundles').fetchone()[0]
    assert first==second


def test_proactive_builds_and_node_warming_yield_to_real_normal_jobs(prepared):
    from test_shared_judge import assignment
    client,store,pump=prepared;value=payload(client,'contest')
    store.prepared.warm('contest',value)
    node=register(client,slots=1,capabilities=[CHECKER_PROTOCOL,BUNDLE_PROTOCOL])
    assert submit(client,'editor','foreground',assignment()).status_code==202
    [first]=claim(client,node,count=1)
    assert first['submission']['submission_id']=='sample'and not first.get('task_type')
    assert final(client,first).status_code==200
    [build]=claim(client,node,count=1);assert build['task_type']==CHECKER_PROTOCOL
    assert complete(client,build,result_archive(value)).status_code==200
    pump()
    assert submit(client,'editor','foreground2',assignment()).status_code==202
    [second]=claim(client,node,count=1);assert not second.get('task_type')
    assert final(client,second).status_code==200
    assert not claim(client,node,count=1)


def test_checker_build_needed_by_real_submission_can_run_while_it_waits(prepared):
    from test_shared_judge import assignment
    client,store,pump=prepared;value=payload(client,'contest')
    assert submit(client,'contest','foreground',value).status_code==202
    assert submit(client,'editor','also-foreground',assignment()).status_code==202
    node=register(client,slots=1,capabilities=[CHECKER_PROTOCOL,BUNDLE_PROTOCOL])
    [build]=claim(client,node,count=1)
    assert build['task_type']==CHECKER_PROTOCOL
    assert complete(client,build,result_archive(value)).status_code==200
    pump();[first]=claim(client,node,count=1)
    assert first['compiled_checker']and not first.get('task_type')


def test_cache_maintenance_does_not_inflate_submission_backlogs_or_duration_samples(prepared):
    import time
    client,store,pump=prepared;value=payload(client,'contest')
    store.prepared.warm('contest',value)
    node=register(client,slots=1,capabilities=[CHECKER_PROTOCOL,BUNDLE_PROTOCOL])
    queue=store.queue_status('contest')
    assert queue['waiting_count']==0 and queue['waiting_positions']=={}
    assert not store.queue_status('editor')['competing_work']
    [build]=claim(client,node,count=1)
    assert complete(client,build,result_archive(value)).status_code==200
    with store.connect()as db:
        assert store.recent_queue_durations(db,'contest',[node],time.time())==[]


def test_paused_service_cannot_block_another_services_shared_checker_build(prepared):
    client,store,pump=prepared
    store.prepared.warm('contest',payload(client,'contest'))
    with store.connect(write=True)as db:db.execute("UPDATE queues SET paused=1 WHERE service='contest'")
    assert submit(client,'editor','foreground',payload(client,'editor')).status_code==202
    node=register(client,slots=1,capabilities=[CHECKER_PROTOCOL,BUNDLE_PROTOCOL])
    [build]=claim(client,node,count=1)
    assert build['task_type']==CHECKER_PROTOCOL
    with store.connect()as db:
        assert db.execute('SELECT service FROM prepared_checkers').fetchone()[0]=='editor'
        assert db.execute("SELECT COUNT(*) FROM jobs WHERE kind=? AND status='cancelled'",(CHECKER_PROTOCOL,)).fetchone()[0]==1
    assert complete(client,build,result_archive(payload(client,'editor'))).status_code==200
    pump();pump()
    [normal]=claim(client,node,count=1)
    assert normal['compiled_checker']and not normal.get('task_type')


def test_coordinator_restart_recovers_only_its_interrupted_bundle_output(prepared):
    client,store,pump=prepared;value=payload(client,'contest')
    status=store.prepared.warm('contest',value)
    with store.connect(write=True)as db:
        db.execute("UPDATE prepared_bundles SET state='building' WHERE key=?",(status['key'],))
    incoming=store.settings.artifact_dir/'incoming'
    interrupted=incoming/'prepared-bundle-interrupted';interrupted.write_bytes(b'partial')
    unrelated=incoming/'service-upload-preserved';unrelated.write_bytes(b'upload')
    Store(store.settings).initialize()
    assert store.prepared.status('contest',status['key'])['state']=='pending'
    assert not interrupted.exists()and unrelated.read_bytes()==b'upload'


@pytest.mark.parametrize("service", ["editor", "contest", "problems"])
def test_only_paired_agents_can_receive_interactive_bundles(prepared, service):
    from zoj_judge_formats.snapshot import INTERACTIVE
    from zoj_judge_formats.prepared import file_hashes
    client, store, pump = prepared
    value = payload(client, service)
    sha = blob(client, service, b"// private conversation driver")
    actor = {**value["package_files"][0], "role": "interactor", "original_filename": "dialogue.cpp",
             "sha256": sha, "url": "artifact://" + sha}
    value["package_files"].append(actor)
    assert sha in file_hashes(value)
    # Do not rely on the caller remembering to declare the capability.
    response = submit(client, service, "interactive", value)
    assert response.status_code == 202, response.text
    normal = [CHECKER_PROTOCOL, BUNDLE_PROTOCOL, "editor-judge-full-v1"]
    node = register(client, capabilities=normal)
    [build] = claim(client, node)
    assert build["task_type"] == CHECKER_PROTOCOL
    assert complete(client, build, result_archive(value)).status_code == 200
    pump()
    assert claim(client, node) == []
    upgraded = register(client, capabilities=[*normal, INTERACTIVE])
    [job] = claim(client, upgraded)
    assert job["compiled_checker"]["key"] == build["checker_build_key"]
    assert job["disk_bundle"]["size"] > 0
    driver, = (item for item in job["package_files"] if item["role"] == "interactor")
    assert driver["sha256"] == sha and driver["runtime_profile_id"] == runtime_profile_id("cpp17")
    assert final(client, job).status_code == 200


@pytest.mark.parametrize("queue", ["normal", "bulk"])
def test_internal_warming_does_not_take_submission_capacity(prepared, queue):
    client, store, pump = prepared
    store.settings.pending_limit = 1
    value = payload(client, "editor")
    store.prepared.warm("editor", value)
    node = register(client, slots=1, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])

    def check_capacity(job_id):
        assert submit(client, "editor", job_id, queue=queue).status_code == 202
        assert submit(client, "editor", job_id+"more").status_code == 429
        assert store.queue_status("editor")["waiting_count"] == 1
        # Clear the foreground request before checking the next warm stage.
        response = client.delete(f"{PREFIX}/editor/jobs/{job_id}", headers=headers("editor"))
        assert response.status_code == 200

    check_capacity("during-checker")
    [build] = claim(client, node, count=1)
    assert build["task_type"] == CHECKER_PROTOCOL
    assert complete(client, build, result_archive(value)).status_code == 200
    pump()
    check_capacity("during-bundle")
    assert claim(client, node, count=1) == []


def test_editor_queue_limit_is_independent_of_storage(prepared):
    client, store, _ = prepared
    settings = store.settings
    settings.pending_limit = 1
    settings.editor_pending_limit = 2
    for service, limit in (("editor", 2), ("contest", 1), ("problems", 1)):
        for i in range(limit):
            assert submit(client, service, f"queued-{i}").status_code == 202
        assert submit(client, service, "overflow").status_code == 429

@pytest.mark.parametrize("checker_only", [True, False])
def test_editor_only_downloads_when_assigned(prepared, checker_only):
    client, store, pump = prepared
    value = payload(client, "editor")
    warm = dict(value, testcases=[]) if checker_only else value
    state = store.prepared.warm("editor", warm)
    # A pre-existing pending bundle may still have the legacy flag.
    with store.connect(write=True) as db:
        db.execute("UPDATE prepared_bundles SET proactive=1 WHERE service='editor'")
    node = register(client, slots=1, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL, "editor-judge-full-v1"])
    [build] = claim(client, node)
    assert build["task_type"] == CHECKER_PROTOCOL
    assert complete(client, build, result_archive(value)).status_code == 200
    pump()
    assert store.prepared.checker("editor", state["checker_key"])["state"] == "ready"
    assert claim(client, node) == []
    assert submit(client, "editor", "ondemand", value).status_code == 202
    pump()
    [job] = claim(client, node)
    assert job["disk_bundle"]["size"] > 0
    assert job["compiled_checker"]["key"] == state["checker_key"]
    assert final(client, job).status_code == 200
    assert claim(client, node) == []


@pytest.mark.parametrize('full_bundle_cache', [False, True])
def test_problem_quota_diagnostics_are_scoped_and_survive_retry(prepared, full_bundle_cache):
    from zoj_judge.history import history

    client, store, pump = prepared
    value = payload(client, "problems")
    store.prepared.warm("problems", value)
    node = register(client, capabilities=[CHECKER_PROTOCOL])
    [build] = claim(client, node)
    uid = build["judge_job_id"]
    store.settings.shared_storage_bytes = 1024
    archive = result_archive(value)
    assert complete(client, dict(build, lease_token="bad"), archive).status_code == 409
    for _ in range(2):
        assert complete(client, build, archive).status_code == 507
    assert "issue" not in history(store, job_id=uid)["items"][0]
    auth = {"X-Judge-Node-Credential": base64.urlsafe_b64encode(NODE_SECRET.encode()).decode(),
            "X-Judge-Lease": build["lease_token"]}
    response = client.post(f"{AGENT}/checker-builds/{uid}/result",
                           json={"error": "do not leak /private/file.cpp"}, headers=auth)
    assert response.status_code == 200
    previous_limit = store.settings.prepared_cache_bytes
    if full_bundle_cache:
        store.settings.prepared_cache_bytes = 1
    pump()
    store.settings.prepared_cache_bytes = previous_limit
    [job] = history(store, job_id=uid)["items"]
    assert "private" not in str(job)
    assert job["issue"]["code"] == "artifact_quota_exceeded"
    assert job["issue"]["source"] == "upload"
    assert job["issue"]["http_status"] == 507 and job["issue"]["occurrences"] == 2
    if full_bundle_cache:
        assert job["related_issue"]["code"] == "bundle_too_large"
        assert job["related_issue"]["source"] == "bundle"
    else:
        assert "related_issue" not in job
        assert store.stats()["services"]["problems"]["storage"]["bundle_bytes"] > 1024
    with store.connect(write=True) as db:
        db.execute("INSERT INTO node_logs(node_id,level,message,created_at) VALUES(?,?,?,1)",
                   (node, "info", f"[judge-agent] claimed {uid}"))
        db.execute("DELETE FROM judge_job_incidents WHERE source='bundle'")
    store.prepared.initialize()
    [log] = store.list_node_logs(node, 10)
    assert log["issue"] == job["issue"]
    assert log.get("related_issue") == job.get("related_issue")
    store.settings.shared_storage_bytes = 64 * 1024**3
    store.prepared.warm("problems", value)
    [retry] = claim(client, node)
    assert complete(client, retry, archive).status_code == 200
    pump()
    assert "issue" not in history(store, job_id=retry["judge_job_id"])["items"][0]
    assert history(store, job_id=uid)["items"][0].get("related_issue") == job.get("related_issue")


def test_successful_upload_does_not_show_stale_rejection(prepared):
    from zoj_judge.history import history

    client, store, _ = prepared
    value = payload(client, "editor")
    store.prepared.warm("editor", value)
    node = register(client, capabilities=[CHECKER_PROTOCOL])
    [build] = claim(client, node)
    assert complete(client, build, b"not a zip").status_code == 422
    assert complete(client, build, result_archive(value)).status_code == 200
    assert "issue" not in history(store, job_id=build["judge_job_id"])["items"][0]


@pytest.mark.parametrize("service", ["contest", "problems"])
def test_cache_uses_current_content_and_keeps_active_assignment(prepared, service):
    from copy import deepcopy

    client, store, pump = prepared
    first = payload(client, service)
    old = store.prepared.warm(service, first)
    node = register(client, capabilities=[CHECKER_PROTOCOL])
    [build] = claim(client, node)
    assert complete(client, build, result_archive(first)).status_code == 200
    pump()
    assert submit(client, service, "before", first).status_code == 202
    [active] = claim(client, node)
    previous = active["disk_bundle"]["sha256"]
    edited = dict(first, problem={"title": "new title", "time_limit_ms": 2000})
    same = store.prepared.warm(service, edited)
    assert same["key"] == old["key"] and same["state"] == "ready"

    changed = payload(client, service, b"new input")
    different = store.prepared.warm(service, changed)
    assert different["key"] != old["key"] and different["checker_state"] == "ready"
    pump()
    assert submit(client, service, "after", changed).status_code == 202
    [new] = claim(client, node)
    assert new["disk_bundle"]["sha256"] != previous
    assert new["compiled_checker"]["sha256"] == active["compiled_checker"]["sha256"]
    modified = deepcopy(changed)
    sha = blob(client, service, b"int main(){return 1;}")
    modified["package_files"][0].update(sha256=sha, url="artifact://"+sha)
    fresh = store.prepared.warm(service, modified)
    assert fresh["key"] != different["key"] and fresh["checker_state"] == "pending"
    assert store.artifact_path(service, previous).is_file()


def test_problem_warm_is_on_demand_even_for_old_proactive_rows(prepared):
    client, store, pump = prepared
    value = payload(client, "problems")
    state = store.prepared.warm("problems", value)
    with store.connect(write=True) as db:
        assert db.execute("SELECT proactive FROM prepared_bundles").fetchone()[0] == 0
        db.execute("UPDATE prepared_bundles SET proactive=1")
    node = register(client, slots=1, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    [build] = claim(client, node)
    assert complete(client, build, result_archive(value)).status_code == 200
    pump()
    assert not claim(client, node)
    assert submit(client, "problems", "on-demand", value).status_code == 202
    [job] = claim(client, node)
    assert job["disk_bundle"]["size"] > 0
    assert job["compiled_checker"]["key"] == state["checker_key"]
    assert final(client, job).status_code == 200
    assert not claim(client, node)


def test_contest_prewarm_stops_at_core(prepared):
    client, store, pump = prepared
    value = payload(client, "contest")
    store.prepared.warm("contest", value)
    node = register(client, slots=1, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    [build] = claim(client, node)
    assert complete(client, build, result_archive(value)).status_code == 200
    pump()
    assert not claim(client, node)
    with store.connect() as db:
        assert db.execute("SELECT COUNT(*) FROM prepared_targets").fetchone()[0] == 0
        assert db.execute("SELECT state FROM prepared_bundles").fetchone()[0] == "ready"


def test_missing_blobs_require_opt_in_and_same_service_and_keep_job_identity(prepared):
    from test_reference_batch_snapshot import snapshot
    client, store, _ = prepared
    full = snapshot(60, False, False)
    slim = io.BytesIO()
    ids = []
    with zipfile.ZipFile(full) as z, zipfile.ZipFile(slim, "w") as out:
        for name in z.namelist():
            if name == "manifest.json" or z.read(name) == b'int main(){}':
                out.writestr(name, z.read(name))
            else:
                ids.append(blob(client, "editor", z.read(name)))
    def probe(service, items):
        return client.post(f"{PREFIX}/{service}/artifacts/lookup", json={"hashes": items}, headers=headers(service))
    assert probe("editor", ids).json()["data"]["present"] == sorted(ids)
    assert probe("problems", ids).json()["data"]["present"] == []
    assert probe("problems", ["bad"]).status_code == 422
    assert probe("problems", [ids[0]] * 2103).status_code == 422
    url = PREFIX + "/problems/snapshots/" + "a"*32
    option = {**headers("problems"), "X-ZOJ-Snapshot-Refs": "1"}
    assert client.post(url, content=slim.getvalue(), headers=headers("problems")).status_code == 422
    assert client.post(url, content=slim.getvalue(), headers=option).status_code == 409
    with zipfile.ZipFile(full) as z:
        for sha in ids:
            blob(client, "problems", z.read("blobs/" + sha))
    assert probe("problems", ids*2).json()["data"]["present"] == sorted(ids)
    assert client.post(url, content=slim.getvalue(), headers=option).status_code == 202
    assert client.post(url, content=full.getvalue(), headers=headers("problems")).status_code == 202
    with store.connect() as db:
        assert db.execute("SELECT count(*) FROM jobs WHERE kind='judge'").fetchone()[0] == 1


def test_quota_rollback_restart_expiration_and_reupload(prepared):
    from zoj_judge import storage
    client, store, _ = prepared
    sha = blob(client, "problems", b"new")
    blob(client, "problems", b"new")
    def used():
        with store.connect() as db:
            return db.execute("SELECT artifacts FROM judge_usage WHERE service='problems'").fetchone()[0]
    assert used() == 3
    with pytest.raises(ValueError), store.connect(write=True) as db:
        db.execute("DELETE FROM artifacts")
        raise ValueError()
    assert used() == 3
    with store.connect(write=True) as db:
        db.execute("DELETE FROM artifacts")
    assert used() == 0
    blob(client, "problems", b"new")
    store.initialize()
    assert used() == 3 and store.artifact_path("problems", sha).read_bytes() == b"new"
    with store.connect(write=True) as db:
        db.executemany("INSERT INTO artifacts VALUES('problems',?,1,0)", [(f"{n:064x}",) for n in range(10000)])
        db.execute("UPDATE judge_usage SET artifacts=0")
    assert storage.reconcile(store)
    assert used() == 10003
    for _ in range(20):
        assert store.maintenance()
    assert not store.maintenance()
    assert not storage.reconcile(store)
    assert used() == 3


def test_scheduled_prewarm_never_fans_out_ready_bundle(prepared):
    client,store,pump=prepared
    value = payload(client, "contest")
    store.prepared.warm("contest",value,distribute=False)
    node = register(client, slots=1, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    [build] = claim(client, node)
    assert complete(client,build,result_archive(value)).status_code==200
    pump()
    assert not claim(client,node)
    for _ in range(2):
        assert store.prepared.warm("contest",value)["state"]=="ready"
    assert not claim(client,node)
    store.prepared.warm("contest",value)
    assert not claim(client,node)


def test_standard_checker_reuse_across_preparation_and_real_jobs(prepared, monkeypatch):
    from zoj_judge import standard_checkers as audited
    client, store, pump = prepared
    first = payload(client, "problems", b"first\n")
    second = payload(client, "problems", b"second\n")
    monkeypatch.setattr(audited, "SOURCES", {"checker.cpp": first["package_files"][0]["sha256"]})
    header = blob(client, "problems", b"// header")
    monkeypatch.setattr(audited, "TESTLIB", header)
    for i, value in enumerate((first, second)):
        for name, sha in [
            ("testlib.h", header),
            ("intake-source.json", blob(client, "problems", str(i).encode())),
            ("sample-001.in", blob(client, "problems", f"example {i}".encode())),
        ]:
            value["package_files"].append({"role": "package-resource", "original_filename": name,
                                           "sha256": sha, "url": "artifact://" + sha})
    warm = store.prepared.warm("problems", first)
    # The snapshot uses content IDs, whereas package preparation uses sha256.
    for item in second["package_files"]:
        item["asset_id"] = item["storage_key"] = item.pop("sha256")
    assert submit(client, "problems", "first", first).status_code == 202
    assert submit(client, "problems", "second", second).status_code == 202
    node = register(client, slots=4, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    [build] = claim(client, node)
    assert build["checker_build_key"] == warm["checker_key"]
    assert [f["original_filename"] for f in build["package_files"]] == ["testlib.h", "checker.cpp"]
    assert complete(client, build, result_archive(build)).status_code == 200
    pump()
    pump()
    jobs = claim(client, node)
    assert len(jobs) == 2
    assert len({j["disk_bundle"]["sha256"] for j in jobs}) == 2
    for job in jobs:
        assert job["compiled_checker"]["key"] == warm["checker_key"] == identity(checker_spec(job))
        assert len(job["package_files"]) == 2
    # Dropped metadata still participates in idempotency and authorization.
    first["package_files"][-1] = second["package_files"][-1]
    assert submit(client, "problems", "first", first).status_code == 409
    first["package_files"][-1] = {"role": "package-resource", "original_filename": "sample-001.in",
                                 "url": "artifact://" + "a" * 64}
    assert submit(client, "problems", "missing", first).status_code == 409


@pytest.mark.parametrize("name", ["std-wcmp.cpp", "lines.cpp"])
def test_standard_build_requires_exact_audited_inputs(name):
    from zoj_judge.standard_checkers import SOURCES, TESTLIB, execution_assignment

    source = {"role": "checker", "source_language": "cpp17", "runtime_profile_id": runtime_profile_id("cpp17"),
              "original_filename": name, "url": "artifact://" + SOURCES[name]}
    header = {"role": "package-resource", "original_filename": "testlib.h", "url": "artifact://" + TESTLIB}
    sample = {"role": "package-resource", "original_filename": "sample-001.out", "url": "artifact://" + "1"*64}
    original = {"package_files": [source, header, sample]}
    assert execution_assignment("problems", original)["package_files"] == [header, source]
    assert len(original["package_files"]) == 3
    for service in ("contest", "editor"):
        assert execution_assignment(service, original) is original
    for field in ("reference_output", "reference_output_batch", "task_type", "bundle_url"):
        other = {**original, field: True}
        assert execution_assignment("problems", other) is other
    for files in (
        [dict(source, url="artifact://" + "2"*64), header, sample],
        [source, dict(header, url="artifact://" + "2"*64), sample],
        [dict(source, runtime_profile_id="other"), header, sample],
        [dict(source, flags="-DOTHER"), header, sample],
        [dict(source, sha256="2"*64), header, sample],
        [source, header, dict(sample, role="interactor")],
        [source, header, dict(sample, original_filename="settings.json")],
        [source, header, dict(sample, name="different")],
        [source, header, dict(sample, url="https://invalid/" + "1"*64)],
        [source, header, sample, sample],
        [source, header, source, sample],
    ):
        other = {"package_files": files}
        assert execution_assignment("problems", other) is other


def test_admin_separates_workload_and_per_store_capacity(prepared):
    client, store, pump = prepared
    value = payload(client, "contest")
    node = register(client, slots=1, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    store.prepared.warm("contest", value)
    assert submit(client, "contest", "visible", value).status_code == 202
    summary = store.stats()["services"]["contest"]
    assert summary["waiting"] == 2
    assert summary["workload"]["checker"]["waiting"] == 1
    assert summary["workload"]["judge"]["waiting"] == 1
    assert summary["storage"] == {
        "artifact_bytes": len(b"int main(){return 0;}hello\n"), "bundle_bytes": 0, "result_bytes": 0,
        "prepared_enabled": True,
    }
    [build] = claim(client, node)
    assert store.stats()["services"]["contest"]["workload"]["checker"] == {"active": 1, "waiting": 0}
    assert complete(client, build, result_archive(value)).status_code == 200
    pump()
    [job] = claim(client, node)
    assert not job.get("task_type")
    services = store.stats()["services"]
    assert services["contest"]["workload"]["prefetch"]["waiting"] == 0
    assert services["contest"]["workload"]["judge"]["active"] == 1
    assert services["contest"]["workload"]["checker"]["active"] == 0
    assert services["problems"]["storage"]["artifact_bytes"] == 0
    for summary in services.values():
        for phase in ("waiting", "active"):
            assert sum(v[phase] for v in summary["workload"].values()) == summary[phase]


def test_cache_inventory_is_read_only_and_scoped(prepared, monkeypatch):
    from test_shared_judge import ADMIN
    client, store, pump = prepared
    path = PREFIX + "/admin/cache"
    permissions = {"judge.server.view"}
    monkeypatch.setattr("zoj_judge.main.admin_session_permissions", lambda *_: permissions)
    value = payload(client, "problems", b"never display contents")
    value["problem"] = {"problem_id": "371"}
    value["submission"]["source_code"] = "secret code"
    result = store.prepared.warm("problems", value, title="테스트 자료")
    key = result["key"]
    details = f"{path}/problems/{key}"
    assert client.get(path, headers=ADMIN).status_code == 403
    assert client.get(details, headers=ADMIN).status_code == 403
    permissions.add("judge.queue.view")

    def query(**params):
        response = client.get(path, headers=ADMIN, params=params)
        assert response.status_code == 200
        assert not any(token in response.text for token in ["artifact://", "source_code", "secret code", "never display"])
        return response.json()["data"]

    assert query()["counts"]["pending"] == 1
    assert query(view="pending", q="테스트")["total"] == 1
    assert query(view="all", q="테스트")["total"] == 0
    node = register(client, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    [build] = claim(client, node)
    assert complete(client, build, result_archive(value)).status_code == 200
    pump()
    assert query(q="371")["total"] == 1
    assert query(q="#371")["total"] == 1
    assert query(q="37")["total"] == 0
    row = query(view="checker", q="checker.cpp")["items"][0]
    assert row["checker_state"] == "ready" and row["size"] > 0
    assert query(page=2)["items"] == []
    assert query(service="editor")["total"] == 0
    assert client.get(f"{path}/editor/{key}", headers=ADMIN).status_code == 404
    with store.connect(write=True) as db:
        db.execute("UPDATE artifacts SET updated_at=100")
    current = client.get(details, headers=ADMIN).json()["data"]
    assert current["downloads"] == []
    assert current["files"]["input"]["present"] == 1
    assert current["files"]["output"]["present"] == 1
    assert current["unique_bytes"] == len(b"never display contentsint main(){return 0;}")
    with store.connect() as db:
        assert db.execute("SELECT MAX(updated_at) FROM artifacts").fetchone()[0] == 100
        h = db.execute("SELECT hash FROM prepared_bundles WHERE key=?", (key,)).fetchone()[0]
    store.artifact_path("problems", h).unlink()
    assert query()["total"] == 0
    assert query(view="failed")["items"][0]["state"] == "missing"
    with store.connect(write=True) as db:
        db.execute("UPDATE prepared_bundles SET state='failed',error='OperationalError: database is locked'")
    assert client.get(details, headers=ADMIN).json()["data"]["bundle_failure"] == "db_busy"
    with store.connect(write=True) as db:
        db.execute("UPDATE prepared_bundles SET error='secret file path'")
    response = client.get(details, headers=ADMIN)
    assert "secret" not in response.text and response.json()["data"]["bundle_failure"] == "other"
    with store.connect(write=True) as db:
        db.execute("DELETE FROM prepared_bundles")
        assert not db.execute("SELECT * FROM prepared_labels").fetchall()


@pytest.mark.parametrize("mode", ["restore", "corrupt", "absent", "slow", "mismatch"])
def test_idle_bundle_promotes_or_regenerates(prepared, monkeypatch, mode):
    import socketserver
    import tempfile
    import threading
    import time
    from zoj_judge import cold_cache, storage, cache_inventory
    client, store, pump = prepared
    value = payload(client, "problems")
    value.pop("package_files")
    key = store.prepared.warm("problems", value)["key"]
    pump()
    with store.connect(write=True) as db:
        h, size = db.execute("SELECT hash,size FROM prepared_bundles").fetchone()
        db.execute("UPDATE prepared_bundles SET updated_at=?", (time.time() - 25*3600,))
    hot = store.artifact_path("problems", h)
    with tempfile.TemporaryDirectory(dir="/tmp") as tmp:
        root = Path(tmp)
        disk = root / "disk"
        disk.mkdir()
        monkeypatch.setattr(cold_cache, "bridge", lambda store: root)
        cold_cache.maintain(store)
        assert not list(root.glob("*.put"))
        cold_cache.sync(root, disk, size*2)
        cold_cache.maintain(store)
        assert len(list(root.glob("*.put"))) == 1
        # Unused prewarmed files may leave SSD only after HDD confirmation.
        assert hot.exists()
        cold_cache.sync(root, disk, size*2)
        cold_cache.maintain(store)
        storage.retire(store)
        assert not hot.exists()
        listing = cache_inventory.inventory(store, view="cold")
        packed_size = (disk / ("problems-" + h)).stat().st_size
        assert packed_size < size
        assert listing["total"] == 1 and listing["items"][0]["cold_size"] == packed_size
        assert listing["counts"]["evicted"] == 0 and listing["ssd"]["used"] == 0
        assert listing["hdd"] == {"used": packed_size, "limit": 2*size}
        assert store.prepared.status("problems", key)["state"] == "evicted"
        if mode == "corrupt":
            (disk / ("problems-" + h)).write_bytes(b"x" * size)
        if mode == "absent":
            (root / "status").unlink()
            assert cache_inventory.inventory(store, view="cold")["total"] == 0

        class Delayed(socketserver.BaseRequestHandler):
            def handle(self):
                time.sleep(.5)

        results = []
        restore = cold_cache.restore

        def record(store, service, key, manifest, path):
            if mode == "mismatch":
                manifest = dict(manifest, files=[])
            results.append(restore(store, service, key, manifest, path))
            return results[-1]

        monkeypatch.setattr(cold_cache, "restore", record)
        with cold_cache.reader(root, disk) as server:
            if mode == "slow":
                server.RequestHandlerClass = Delayed
            thread = threading.Thread(target=server.serve_forever, args=(.02,), daemon=True)
            thread.start()
            try:
                assert submit(client, "problems", "normal", value).status_code == 202
                assert store.prepared.status("problems", key)["state"] == "pending"
                pump()
                assert results == [mode == "restore"]
                assert hashlib.sha256(hot.read_bytes()).hexdigest() == h
                node = register(client, capabilities=[BUNDLE_PROTOCOL])
                [job] = claim(client, node)
                assert job["disk_bundle"]["sha256"] == h
                assert submit(client, "problems", "second", value).status_code == 202
                pump()
                assert len(results) == 1
                with store.connect(write=True) as db:
                    db.execute("UPDATE prepared_bundles SET updated_at=?", (time.time() - 25*3600,))
                cold_cache.maintain(store)
                assert store.prepared.status("problems", key)["state"] == "ready"
                cold_cache.sync(root, disk, packed_size - 1)
                cold_cache.maintain(store)
                assert cache_inventory.inventory(store, view="cold")["total"] == 0
            finally:
                server.shutdown()
                thread.join()


def test_missing_file_and_retry_after_transient_failure(prepared):
    client, store, pump = prepared
    value = payload(client, "problems")
    value.pop("package_files")
    key = store.prepared.warm("problems", value)["key"]
    pump()
    with store.connect() as db:
        h = db.execute("SELECT hash FROM prepared_bundles").fetchone()[0]
    hot = store.artifact_path("problems", h)
    hot.unlink()
    assert submit(client, "problems", "lost", value).status_code == 202
    assert store.prepared.status("problems", key)["state"] == "pending"
    pump()
    assert hot.is_file()
    with store.connect(write=True) as db:
        db.execute("UPDATE prepared_bundles SET state='failed',error='disk headroom',hash=NULL,size=NULL")
    assert submit(client, "problems", "recent", value).status_code == 202
    assert store.prepared.status("problems", key)["state"] == "failed"
    with store.connect(write=True) as db:
        db.execute("UPDATE prepared_bundles SET updated_at=updated_at-301")
    assert submit(client, "problems", "retry", value).status_code == 202
    assert store.prepared.status("problems", key)["state"] == "pending"
    pump()
    assert store.prepared.status("problems", key)["state"] == "ready"


def plain_bundle(prepared, service, data, until=None):
    client, store, pump = prepared
    value = payload(client, service, data)
    value.pop("package_files")
    entry = store.prepared.warm(service, value, distribute=False, protect_until=until)
    pump()
    with store.connect() as db:
        row = db.execute("SELECT * FROM prepared_bundles WHERE key=? AND service=?",
                         (entry["key"], service)).fetchone()
    assert row["state"] == "ready", row["error"]
    return value, row


@pytest.mark.parametrize("service", ["contest", "problems"])
def test_compaction_and_output_edit_preserve_lease(prepared, service):
    from copy import deepcopy
    client, store, pump = prepared
    value, old = plain_bundle(prepared, service, b"original")
    digest = hashlib.sha256(b"original").hexdigest()
    with store.connect(write=True) as db:
        db.execute("UPDATE artifacts SET updated_at=updated_at-601")
        db.execute("UPDATE prepared_bundles SET updated_at=0,last_used_at=1")
    store.maintenance()
    assert not store.artifact_path(service, digest).exists()
    assert store.cached_artifacts(service, [digest]) == {digest: 8}
    assert not store.cached_artifacts("editor", [digest])
    assert submit(client, service, "original", value).status_code == 202
    node = register(client, capabilities=[BUNDLE_PROTOCOL])
    [job] = claim(client, node)
    assert job["disk_bundle"]["sha256"] == old["hash"]
    url = job["testcases"][0]["output_url"]
    assert client.get(url).content == b"original"
    revised = deepcopy(value)
    replacement = blob(client, service, b"replacement")
    revised["testcases"][0]["output_url"] = "artifact://" + replacement
    assert submit(client, service, "update", revised).status_code == 202
    pump()
    [second] = claim(client, node)
    assert second["disk_bundle"]["sha256"] != old["hash"]
    assert client.get(second["testcases"][0]["output_url"]).content == b"replacement"
    assert client.get(second["testcases"][0]["input_url"]).content == b"original"
    assert client.get(url).content == b"original"
    assert final(client, job).status_code == 200
    assert client.get(url).status_code == 404
    assert final(client, second).status_code == 200
    with store.connect() as db:
        assert not db.execute("SELECT 1 FROM packed_job_files").fetchone()


@pytest.mark.parametrize("service", ["contest", "problems"])
def test_shared_bundle_exempt_from_file_pool(prepared, service):
    from zoj_judge import cache_inventory, storage
    client, store, pump = prepared
    store.settings.shared_storage_bytes = 1024
    _, row = plain_bundle(prepared, service, b"x" * 700)
    assert row["size"] > 1024
    remaining = 1024 - 700 - len(b"int main(){return 0;}")
    blob(client, service, b"y" * remaining)
    # Another service shares the same cap, but reusable bundles never count twice.
    assert cache_inventory.inventory(store)["shared"] == {"used": 1024, "limit": 1024}
    h = hashlib.sha256(b"z").hexdigest()
    r = client.put(f"{PREFIX}/editor/artifacts/{h}", headers=headers("editor"), content=b"z")
    assert r.status_code == 507 and "artifact_quota_exceeded" in r.text
    assert not storage.reconcile(store)
    summary = store.stats()["services"][service]["storage"]
    assert summary["artifact_bytes"] == 1024
    assert summary["bundle_bytes"] == cache_inventory.inventory(store)["ssd"]["used"] == row["size"]
    assert store.artifact_path(service, row["hash"]).is_file()


def test_ssd_admission_uses_global_lru(prepared):
    import time
    client, store, _ = prepared
    packages = [plain_bundle(prepared, "problems", data) for data in (b"one", b"two", b"tri")]
    size = packages[0][1]["size"]
    store.settings.prepared_cache_bytes = 3*size
    with store.connect(write=True) as db:
        for i, (_, row) in enumerate(packages):
            db.execute("UPDATE prepared_bundles SET updated_at=?,last_used_at=? WHERE key=?", (i, i, row["key"]))
    store.maintenance()
    # Oldest package is reused. It must survive the next insertion.
    assert submit(client, "problems", "touch", packages[0][0]).status_code == 202
    node = register(client, capabilities=[BUNDLE_PROTOCOL])
    [job] = claim(client, node)
    assert final(client, job).status_code == 200
    _, contest = plain_bundle(prepared, "contest", b"pin", int(time.time()) + 90000)
    assert contest["size"] == size
    def ready():
        with store.connect() as db:
            return {r[0] for r in db.execute("SELECT hash FROM prepared_bundles WHERE state='ready'")}
    survivor = packages[0][1]["hash"]
    assert ready() == {survivor, packages[2][1]["hash"], contest["hash"]}
    with store.connect(write=True) as db:
        with pytest.raises(ValueError, match="busy"):
            store.prepared.make_room(db, 3*size)
    assert len(ready()) == 3
    with store.connect(write=True) as db:
        store.prepared.make_room(db, size, service="contest")
    assert ready() == {survivor, contest["hash"]}
    with store.connect(write=True) as db:
        db.execute("UPDATE prepared_bundles SET protected_until=1")
        store.prepared.make_room(db, 3*size)
    assert not ready()


@pytest.fixture
def archive_disk(prepared, monkeypatch):
    import tempfile
    import threading
    from zoj_judge import cold_cache
    with tempfile.TemporaryDirectory(dir="/tmp") as tmp:
        root = Path(tmp)
        disk = root / "disk"
        disk.mkdir()
        monkeypatch.setattr(cold_cache, "bridge", lambda store: root)
        cold_cache.sync(root, disk, 1024**2)
        with cold_cache.reader(root, disk) as server:
            thread = threading.Thread(target=server.serve_forever, args=(.01,), daemon=True)
            thread.start()
            try:
                yield root, disk
            finally:
                server.shutdown()
                thread.join()


def test_cold_only_after_compaction_and_two_simultaneous_hits(prepared, archive_disk):
    from concurrent.futures import ThreadPoolExecutor
    from zoj_judge import cold_cache, cache_inventory
    client, store, _ = prepared
    root, disk = archive_disk
    value, row = plain_bundle(prepared, "problems", b"cold only")
    digest = hashlib.sha256(b"cold only").hexdigest()
    cold_cache.sync(root, disk, 1024**2)
    cold_cache.maintain(store)
    with store.connect(write=True) as db:
        db.execute("UPDATE artifacts SET updated_at=updated_at-610")
    store.maintenance()
    assert not store.artifact_path("problems", digest).exists()
    hot = store.artifact_path("problems", row["hash"])
    assert not hot.exists()
    assert cache_inventory.details(store, "problems", row["key"])["unique_bytes"] == 9
    assert not hot.exists()
    before = store.stats()["services"]["problems"]["storage"]
    assert before["bundle_bytes"] == 0
    store.settings.shared_storage_bytes = 1024
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert list(pool.map(lambda _: store.cached_artifacts("problems", [digest]), range(2))) == [{digest: 9}]*2
    assert hot.read_bytes() == zstd.decompress((disk / ("problems-" + row["hash"])).read_bytes())
    after = store.stats()["services"]["problems"]["storage"]
    assert after["bundle_bytes"] == row["size"]
    assert after["artifact_bytes"] == before["artifact_bytes"]
    cold_cache.maintain(store)
    assert hot.exists()
    assert submit(client, "problems", "hot", value).status_code == 202


def test_contest_pin_deadline_and_self_repair(prepared, archive_disk):
    import time
    from zoj_judge import cold_cache
    client, store, pump = prepared
    root, disk = archive_disk
    until = int(time.time()) + 86400
    value, row = plain_bundle(prepared, "contest", b"protected", until)
    name = "contest-" + row["hash"]
    hot = store.artifact_path("contest", row["hash"])
    cold_cache.sync(root, disk, 1024**2)
    cold_cache.maintain(store)
    path = f"{PREFIX}/contest/prepared/{row['key']}/protect"
    assert client.post(path, params={"until": until}, headers=headers("problems")).status_code in (401, 403)
    def check(deadline):
        return client.post(path, params={"until": deadline}, headers=headers("contest")).json()["data"]
    assert check(until + 300)["healthy"]
    assert check(until)["protected_until"] == until + 300
    assert (root / (name + ".pin")).stat().st_mtime == until + 300
    cold_cache.sync(root, disk, 1)
    assert (disk / name).is_file()
    cold_cache.sync(root, disk, 1024**2)
    old = hot.read_bytes()
    hot.write_bytes(b"!" * len(old))
    assert check(until)["healthy"]
    assert hot.read_bytes() == old
    (disk / name).write_bytes(b"?" * len(old))
    cold_cache.sync(root, disk, 1024**2)
    assert check(until)["healthy"]
    cold_cache.sync(root, disk, 1024**2)
    assert zstd.decompress((disk / name).read_bytes()) == old
    hot.unlink()
    (disk / name).unlink()
    cold_cache.sync(root, disk, 1024**2)
    assert not check(until)["healthy"]
    store.prepared.warm("contest", value, distribute=False, protect_until=until)
    pump()
    assert check(until)["healthy"]
    assert hot.read_bytes() == old


def test_retirement_failure_isolated_retry_and_reupload(prepared, monkeypatch):
    from zoj_judge import storage
    client, store, _ = prepared
    digests = [blob(client, "problems", data) for data in (b"retry", b"replace", b"other")]
    files = [store.artifact_path("problems", h) for h in digests]
    original = Path.unlink
    def locked(path, **kw):
        if path in files[:2]:
            raise PermissionError("busy")
        return original(path, **kw)
    with store.connect(write=True) as db:
        db.execute("UPDATE artifacts SET updated_at=0")
    with monkeypatch.context() as patch:
        patch.setattr(Path, "unlink", locked)
        store.maintenance()
    assert [p.exists() for p in files] == [True, True, False]
    with store.connect() as db:
        assert db.execute("SELECT count(*) FROM retired_artifacts").fetchone()[0] == 2
    blob(client, "problems", b"replace")
    storage.retire(Store(store.settings))
    assert [p.exists() for p in files] == [False, True, False]
    assert not storage.reconcile(store)
    with store.connect() as db:
        assert not db.execute("SELECT 1 FROM retired_artifacts").fetchone()


def test_hdd_lru_limits_bad_upload_and_cleanup_errors(archive_disk, monkeypatch):
    import os
    import time
    from zoj_judge import cold_cache
    root, disk = archive_disk
    def queue(data, service="problems"):
        name = service + "-" + hashlib.sha256(data).hexdigest()
        (root / (name + ".put")).write_bytes(data)
        return name
    def sync():
        cold_cache.sync(root, disk, 3 * len(zstd.ZstdCompressor(write_checksum=True).compress(b"keep")))
    pin, a, b = queue(b"keep", "contest"), queue(b"cold"), queue(b"warm")
    sync()
    until = time.time() + 86400
    (root / (pin + ".pin")).touch()
    os.utime(root / (pin + ".pin"), (until, until))
    for i, name in enumerate([pin, a, b]):
        os.utime(root / (name + ".ok"), (i, i))
    queue(bytes(range(64)))
    queue(bytes(range(25)))
    bad = queue(b"damaged")
    (root / (bad + ".put")).write_bytes(b"invalid")
    sync()
    assert {f.name for f in disk.iterdir()} == {pin, a, b}
    new = queue(b"next")
    original = Path.unlink
    def busy(path, **kw):
        if path == disk / a:
            raise PermissionError("busy")
        return original(path, **kw)
    with monkeypatch.context() as patch:
        patch.setattr(Path, "unlink", busy)
        sync()
    assert (root / (new + ".put")).exists()
    assert {f.name for f in disk.iterdir()} == {pin, a, b}
    sync()
    assert {f.name for f in disk.iterdir()} == {pin, new, b}
    assert not (root / (a + ".ok")).exists()
    (root / (b + ".ok")).unlink()
    (disk / ".copy-interrupted").write_bytes(b"leftover")
    sync()
    assert (root / (b + ".ok")).is_file()
    assert not (disk / ".copy-interrupted").exists()
    os.utime(root / (pin + ".pin"), (0, 0))
    both = queue(b"12345678")
    sync()
    assert {f.name for f in disk.iterdir()} == {b, both}
    assert not list(root.glob("*.pin"))
    assert not list(root.glob("*.put"))


def test_cold_eviction_cleans_index_and_accepts_fresh_source(prepared, archive_disk):
    from zoj_judge import cold_cache
    client, store, pump = prepared
    root, disk = archive_disk
    value, row = plain_bundle(prepared, "problems", b"new upload")
    digest = hashlib.sha256(b"new upload").hexdigest()
    cold_cache.sync(root, disk, 1024**2)
    cold_cache.maintain(store)
    with store.connect(write=True) as db:
        db.execute("UPDATE artifacts SET updated_at=0")
    store.maintenance()
    cold_cache.sync(root, disk, 1)
    cold_cache.maintain(store)
    assert not store.cached_artifacts("problems", [digest])
    with store.connect() as db:
        for table in ("bundle_members", "prepared_cold", "bundle_staging", "retired_artifacts"):
            assert not db.execute(f"SELECT 1 FROM {table}").fetchone()
    assert submit(client, "problems", "miss", value).status_code == 409
    cold_cache.sync(root, disk, 1024**2)
    blob(client, "problems", b"new upload")
    assert submit(client, "problems", "restored", value).status_code == 202
    pump()
    assert store.artifact_path("problems", row["hash"]).is_file()


def test_damaged_hot_cache_misses_after_compaction(prepared):
    client, store, pump = prepared
    value, row = plain_bundle(prepared, "problems", b"repair")
    hot = store.artifact_path("problems", row["hash"])
    with store.connect(write=True) as db:
        db.execute("UPDATE artifacts SET updated_at=updated_at-601")
    store.maintenance()
    original = hot.read_bytes()
    hot.write_bytes(b"x" * len(original))
    digest = hashlib.sha256(b"repair").hexdigest()
    assert not store.cached_artifacts("problems", [digest])
    assert blob(client, "problems", b"repair") == digest
    assert submit(client, "problems", "after-loss", value).status_code == 202
    pump()
    assert hot.read_bytes() == original


def test_retiring_individual_files_does_not_scan_each_bundle(prepared):
    client, store, _ = prepared
    raw = blob(client, "problems", b"temporary")
    with store.connect(write=True) as db:
        db.executemany("INSERT INTO bundle_members VALUES('problems',?,?,1)",
                       ((f"{n:064x}", "a"*64) for n in range(20000)))
        # Bound SQLite VM work, independent of wall time or disk speed.
        db.set_progress_handler(lambda: 1, 10000)
        try:
            db.execute("DELETE FROM artifacts WHERE service='problems' AND hash=?", (raw,))
        finally:
            db.set_progress_handler(None, 0)
        assert db.execute("SELECT COUNT(*) FROM bundle_members").fetchone()[0] == 20000


def test_contest_edits_keep_both_bundles_until_grace_expires(prepared, archive_disk):
    import time
    from zoj_judge import cold_cache, storage
    client, store, pump = prepared
    root, disk = archive_disk
    until = int(time.time()) + 86400
    _, prior = plain_bundle(prepared, "contest", b"previous", until)
    _, latest = plain_bundle(prepared, "contest", b"current", until)
    _, idle = plain_bundle(prepared, "problems", b"other")
    cold_cache.sync(root, disk, 1024**2)
    cold_cache.maintain(store)
    storage.retire(store)
    with store.connect() as db:
        assert store.prepared.usage(db) == prior["size"] + latest["size"]
    cold_cache.sync(root, disk, sum(p.stat().st_size for p in disk.glob("contest-*")))
    for row in (prior, latest):
        assert store.artifact_path("contest", row["hash"]).exists()
        assert (disk / ("contest-" + row["hash"])).is_file()
    assert not (disk / ("problems-" + idle["hash"])).exists()
    assert not store.artifact_path("problems", idle["hash"]).exists()


def test_preparation_pins_source_archive_and_loose_files_until_commit(prepared, archive_disk):
    from copy import deepcopy
    from zoj_judge import cold_cache, storage
    client, store, pump = prepared
    root, disk = archive_disk
    value, old = plain_bundle(prepared, "problems", b"shared")
    with store.connect(write=True) as db:
        db.execute("UPDATE artifacts SET updated_at=0")
    store.maintenance()
    changed = deepcopy(value)
    answer = blob(client, "problems", b"updated")
    changed["testcases"][0]["output_url"] = "artifact://" + answer
    key = store.prepared.warm("problems", changed)["key"]
    with store.connect(write=True) as db:
        db.execute("UPDATE artifacts SET updated_at=0")
    cold_cache.sync(root, disk, 1024**2)
    cold_cache.maintain(store)
    store.maintenance()
    assert store.artifact_path("problems", old["hash"]).exists()
    assert store.artifact_path("problems", answer).exists()
    store.settings.prepared_cache_bytes = old["size"]
    with pytest.raises(ValueError, match="busy"):
        store.prepared.reserve(1)
    store.settings.prepared_cache_bytes = 1024**2
    pump()
    assert store.prepared.status("problems", key)["state"] == "ready"
    with store.connect() as db:
        assert not db.execute("SELECT 1 FROM bundle_build_files").fetchone()
    cold_cache.maintain(store)
    storage.retire(store)
    assert not store.artifact_path("problems", old["hash"]).exists()


def test_cache_clock_covers_only_the_shared_gate_and_preserves_contest_labels(prepared):
    from zoj_judge.cache_inventory import inventory
    from zoj_judge.history import history
    client, store, pump = prepared
    value = payload(client, "contest")
    value["problem"] = {"problem_id": "p1", "problem_code": "A", "title": "러닝 칼로리",
                        "contest_title": "2026 ZOAC", "statement": "private text"}

    def logs():
        return {row["id"]: row for row in history(store)["items"]}

    assert submit(client, "contest", "first", value).status_code == 202
    node = register(client, slots=4, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    [build] = claim(client, node)
    assert complete(client, build, result_archive(value)).status_code == 200
    assert logs()["first"]["cache_timing"]["finished_at"] is None
    assert submit(client, "contest", "second", value).status_code == 202
    assert submit(client, "contest", "aborted", value).status_code == 202
    store.cancel("contest", "aborted")
    pump()
    earlier = logs()
    assert earlier["aborted"]["cache_timing"]["outcome"] == "interrupted"
    assert earlier["aborted"]["cache_timing"]["finished_at"] == earlier["aborted"]["finished_at"]
    end = earlier["first"]["cache_timing"]["finished_at"]
    assert earlier["second"]["cache_timing"]["finished_at"] == end
    assert end and earlier["first"]["first_assigned_at"] is None
    assert submit(client, "contest", "hit", value).status_code == 202
    jobs = claim(client, node, count=4)
    assert len(jobs) == 3
    for job in jobs:
        assert "contest_title" not in job["problem"]
        assert final(client, job).status_code == 200
    after = logs()
    assert len(history(store, kind="checker")["items"]) == 1
    assert {item["id"] for item in history(store, kind="work")["items"]} == {"first", "second", "hit", "aborted"}
    assert "cache_timing" not in after["hit"]
    for name in ("first", "second"):
        row = after[name]
        assert row["cache_timing"] == {"started_at": row["created_at"], "finished_at": end, "outcome": "ready"}
        assert row["created_at"] <= end <= row["first_assigned_at"]
    assert all(row["contest_title"] == "2026 ZOAC" and row["problem_title"] == "러닝 칼로리"
               and row["problem_code"] == "A" for row in after.values())
    assert "private text" not in str(after)
    assert any(row.get("cache_timing") == after["first"]["cache_timing"]
               for row in store.stats()["services"]["contest"]["recent_jobs"])
    for q in ("2026", "zoac", "칼로리"):
        [entry] = inventory(store, q=q)["items"]
        assert entry["labels"] == [{"reference": "p1", "title": "러닝 칼로리",
                                    "contest_title": "2026 ZOAC", "problem_code": "A"}]


def test_dedicated_compiler_slots_never_lease_to_normal_nodes(prepared, monkeypatch):
    from zoj_judge import core_compiler
    from zoj_judge.history import history
    from zoj_judge.store import JudgeError
    client, store, pump = prepared
    store.settings.core_checker_slots = 8
    node = register(client, slots=12, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    for index in range(9):
        value = payload(client, "contest")
        value["package_files"][0]["original_filename"] = f"checker{index}.cpp"
        assert submit(client, "contest", str(index), value).status_code == 202
    assert claim(client, node) == []
    store.pause("contest", True)
    assert core_compiler.claim(store, 8) == []
    store.pause("contest", False)
    slots = core_compiler.claim(store, 20)
    assert len(slots) == 8 and not core_compiler.claim(store, 1)
    assert store.queue_status("contest")["active_count"] == 0
    assert claim(client, node) == []
    row, token = slots[0]
    with pytest.raises(JudgeError, match="lease_conflict"):
        store.prepared.complete_checker(row["core_id"], None, "bad", error="denied")

    def fake(store, service, job, out):
        archive = result_archive(job)
        out.write(archive)
        return len(archive), hashlib.sha256(archive).hexdigest()

    monkeypatch.setattr(core_compiler, "compile_archive", fake)
    core_compiler.execute(store, row, token)
    assert len(core_compiler.claim(store, 8)) == 1
    pump()
    [solution] = claim(client, node)
    assert solution["compiled_checker"] and solution["disk_bundle"]
    assert final(client, solution).status_code == 200
    builds = history(store, kind="checker")["items"]
    assert len(builds) == 9 and all(job["node_name"] == core_compiler.NAME for job in builds)
    assert sum(job["status"] == "completed" for job in builds) == 1
    assert len(store.stats()["nodes"]) == 1


def test_ssd_lookup_timing_is_scoped_to_operation(prepared, archive_disk):
    from zoj_judge import cold_cache, history
    client, store, _ = prepared
    root, disk = archive_disk
    value, row = plain_bundle(prepared, "problems", b"restore me")
    h = hashlib.sha256(b"restore me").hexdigest()
    cold_cache.sync(root, disk, 1024**2)
    cold_cache.maintain(store)
    with store.connect(write=True) as db:
        db.execute("UPDATE artifacts SET updated_at=updated_at-610")
    store.maintenance()
    for op in ("cold", "hit"):
        response = client.post(f"{PREFIX}/problems/artifacts/lookup", json={"hashes": [h]},
            headers={**headers("problems"), "X-ZOJ-Judge-Job-Id": op})
        assert response.status_code == 200
        assert submit(client, "problems", op, value).status_code == 202
    jobs = {r["id"]: r for r in history.history(store)["items"]}
    [event] = jobs["cold"]["restores"]
    assert event["outcome"] == "restored" and event["size"] == row["size"]
    assert event["started_at"] <= event["finished_at"] <= jobs["cold"]["created_at"]
    assert not jobs["hit"].get("restores")


def test_problems_snapshot_log_label_requires_matching_project(prepared):
    from test_reference_batch_snapshot import snapshot
    from zoj_judge import history
    client, store, _ = prepared
    for index, number in enumerate(("41", "99")):
        op = str(index) * 32
        archive = io.BytesIO()
        with zipfile.ZipFile(snapshot(1, flag=False, reference=False)) as src, zipfile.ZipFile(archive, "w") as out:
            for file in src.namelist():
                raw = src.read(file)
                if file == "manifest.json":
                    doc = json.loads(raw)
                    project = hashlib.sha256(b"problems:41").hexdigest()[:32]
                    doc.update(project_id=project, operation_id=op)
                    raw = json.dumps(doc)
                out.writestr(file, raw)
        title = "서로 낯선 정수" if index == 0 else "다른 문제"
        response = client.post(f"{PREFIX}/problems/snapshots/{op}", content=archive.getvalue(),
            headers={**headers("problems"), "X-ZOJ-Problem-Number": number,
                     "X-ZOJ-Problem-Title": base64.b64encode(title.encode()).decode()})
        assert response.status_code == 202
        job = next(r for r in history.history(store)["items"] if r["id"] == op)
        assert (job["problem_code"], job["problem_title"]) == ("41", "서로 낯선 정수")


def test_inventory_counts_shared_compilers_once_and_checks_files(prepared):
    from zoj_judge.cache_inventory import inventory
    client, store, pump = prepared
    for data in (b"one", b"two"):
        store.prepared.warm("editor", payload(client, "editor", data))
    node = register(client, slots=1, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    [build] = claim(client, node)
    assert complete(client, build, result_archive(payload(client, "editor"))).status_code == 200
    pump()
    pump()
    result = inventory(store, view="checker")
    assert result["total"] == len(result["items"]) == 1
    assert result["counts"]["all"] == result["items"][0]["bundle_count"] == 2
    with store.connect(write=True) as db:
        db.execute("UPDATE prepared_bundles SET state='evicted',hash=NULL,size=NULL")
        sha = db.execute("SELECT hash FROM prepared_checkers").fetchone()[0]
    assert inventory(store, view="all")["total"] == 0
    assert inventory(store, view="checker")["items"][0]["bundle_count"] == 0
    store.artifact_path("editor", sha).unlink()
    assert inventory(store, view="checker")["total"] == 0


def test_legacy_archive_migrates_in_place_and_rejects_truncation(archive_disk):
    import os
    from zoj_judge import cold_cache
    root, disk = archive_disk
    raw = b"PK" + b"test data\n" * 500000
    name = "problems-" + hashlib.sha256(raw).hexdigest()
    path, marker = disk / name, root / (name + ".ok")
    path.write_bytes(raw)
    marker.touch()
    os.utime(marker, (100, 100))
    with path.open("rb") as source:
        assert b"".join(cold_cache._blocks(source)) == raw
    cold_cache.sync(root, disk, len(raw), migrate=True)
    assert marker.stat().st_mtime == 100
    assert int(marker.read_text()) == path.stat().st_size < len(raw)
    assert zstd.decompress(path.read_bytes()) == raw
    before = path.stat().st_ino
    cold_cache.sync(root, disk, len(raw), migrate=True)
    assert before == path.stat().st_ino
    path.write_bytes(path.read_bytes()[:-1])
    cold_cache.sync(root, disk, len(raw))
    assert not marker.exists() and not path.exists()


def test_changed_problem_files_recompress_and_promote_the_matching_revision(prepared, archive_disk):
    from test_problem_package_workload import package
    from zoj_judge import cold_cache, storage
    client, store, pump = prepared
    root, disk = archive_disk
    node = register(client, slots=8, capabilities=[CHECKER_PROTOCOL, BUNDLE_PROTOCOL])
    with zipfile.ZipFile(package()) as archive:
        manifest = json.loads(archive.read("manifest.json"))
    files = {"checker.cpp": b"int main(){return 0;}", "in.txt": b"2\n", "out.txt": b"4\n"}
    cases = manifest["testcase_sets"][0]["testcases"]
    versions = set()
    for version in range(4):
        if version == 1:
            cases.append({"display_order": 2, "input": "second.in", "output": "second.out"})
            files.update({"second.in": b"3\n", "second.out": b"8\n"})
        if version == 2:
            files.update({"in.txt": b"5\n", "out.txt": b"32\n"})
        if version == 3:
            files["second.out"] = b"9\n"
        manifest["files"] = [{"path": k, "size": len(v), "sha256": hashlib.sha256(v).hexdigest()}
                             for k, v in files.items()]
        content = io.BytesIO()
        with zipfile.ZipFile(content, "w") as package_zip:
            package_zip.writestr("manifest.json", json.dumps(manifest))
            for name, data in files.items():
                package_zip.writestr(name, data)
        response = client.post(PREFIX + "/problems/package/validate", headers=headers("problems"),
                               content=content.getvalue())
        assert response.status_code == 200, response.text
        value = payload(client, "problems", files["in.txt"])
        value["testcases"] = [{"display_order": item["index"], "input_url": "artifact://" + item["input_sha"],
                               "output_url": "artifact://" + item["answer_sha"]}
                              for item in response.json()["data"]["judge"]["testcases"]]
        if version == 0:
            [build] = claim(client, node)
            assert complete(client, build, result_archive(value)).status_code == 200
        pump()
        [handoff] = root.glob("*.put")
        digest = handoff.stem.removeprefix("problems-")
        assert digest not in versions
        versions.add(digest)
        cold_cache.sync(root, disk, 1024**2)
        cold_cache.maintain(store)
        storage.retire(store)
        hot = store.artifact_path("problems", digest)
        assert not hot.exists()
        packed = disk / ("problems-" + digest)
        assert packed.read_bytes().startswith(zstd.FRAME_HEADER)
        assert submit(client, "problems", f"revision-{version}", value).status_code == 202
        pump()
        job = next(job for job in claim(client, node) if not job.get("task_type"))
        assert job["disk_bundle"]["sha256"] == digest
        assert hot.read_bytes() == zstd.decompress(packed.read_bytes())
        with zipfile.ZipFile(hot) as archive:
            blobs = {archive.read(name) for name in archive.namelist() if name.startswith("blobs/")}
            assert set(files.values()) - {files["checker.cpp"]} <= blobs
            assert not (blobs & ({b"2\n", b"4\n", b"8\n"} - set(files.values())))
    assert len(list(disk.glob("problems-*"))) == 4

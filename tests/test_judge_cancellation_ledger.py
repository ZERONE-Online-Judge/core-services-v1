from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from threading import Barrier

import pytest

from test_shared_judge import (
    AGENT, PREFIX, admin_permissions, assignment, claim, client, final, headers,
    register, settings, status, submit,
)
from zoj_judge.main import JobSubmission
from zoj_judge.store import Store
from zoj_judge_formats.catalog import bundle_profile


def test_unknown_cancel_is_idempotent_durable_and_service_scoped(client, settings):
    route = f'{PREFIX}/editor/jobs/not-created'
    first = client.delete(route, headers=headers('editor'))
    second = client.delete(route, headers=headers('editor'))
    assert first.status_code == second.status_code == 200
    assert first.json() == second.json()
    assert first.json()['data']['status'] == 'cancelled'
    assert status(client, 'contest', 'not-created').status_code == 404
    Store(settings).initialize()
    assert status(client, 'editor', 'not-created').json() == first.json()


def test_cancel_before_create_never_creates_work_or_requires_artifacts(client, settings):
    assert client.delete(f'{PREFIX}/contest/jobs/late', headers=headers('contest')).status_code == 200
    value = assignment()
    value['testcases'] = [{'display_order': 1, 'input_url': 'artifact://' + 'a' * 64,
                          'output_url': 'artifact://' + 'b' * 64}]
    response = submit(client, 'contest', 'late', value)
    assert response.status_code == 202 and response.json()['data']['status'] == 'cancelled'
    assert submit(client, 'contest', 'late', assignment('different')).json()['data']['status'] == 'cancelled'
    assert claim(client, register(client)) == []
    with Store(settings).connect() as db:
        assert db.execute('SELECT COUNT(*) FROM jobs').fetchone()[0] == 0
        assert db.execute('SELECT COUNT(*) FROM job_artifacts').fetchone()[0] == 0


def test_snapshot_cancel_before_create_skips_decode_and_artifact_writes(client, settings):
    assert client.delete(f'{PREFIX}/editor/jobs/late-zip', headers=headers('editor')).status_code == 200
    response = client.post(f'{PREFIX}/editor/snapshots/late-zip', headers=headers('editor'), content=b'not a zip')
    assert response.status_code == 202 and response.json()['data']['status'] == 'cancelled'
    with Store(settings).connect() as db:
        assert db.execute('SELECT COUNT(*) FROM artifacts').fetchone()[0] == 0


def test_create_cancel_race_always_finishes_nonrunnable(client, settings):
    store = Store(settings)
    for number in range(25):
        barrier = Barrier(2)
        job_id = 'racing-' + str(number)
        payload = JobSubmission(id=job_id, assignment=assignment())
        def create():
            barrier.wait(timeout=5)
            return store.create('contest', payload, set())
        def cancel():
            barrier.wait(timeout=5)
            return store.cancel('contest', job_id)
        with ThreadPoolExecutor(max_workers=2) as pool:
            one, two = pool.submit(create), pool.submit(cancel)
            one.result(timeout=10)
            assert two.result(timeout=10)['status'] == 'cancelled'
        assert store.status('contest', job_id)['status'] == 'cancelled'
    with store.connect() as db:
        assert db.execute("SELECT COUNT(*) FROM jobs WHERE status!='cancelled'").fetchone()[0] == 0


def test_completed_result_is_unchanged_by_cancel(client):
    assert submit(client, 'contest', 'completed').status_code == 202
    [job] = claim(client, register(client))
    assert final(client, job).status_code == 200
    before = status(client, 'contest', 'completed').json()
    response = client.delete(f'{PREFIX}/contest/jobs/completed', headers=headers('contest'))
    assert response.json() == before
    assert status(client, 'contest', 'completed').json() == before


def test_cancelled_ledger_survives_terminal_job_gc(client, settings):
    assert submit(client, 'contest', 'retired').status_code == 202
    client.delete(f'{PREFIX}/contest/jobs/retired', headers=headers('contest'))
    store = Store(settings)
    with store.connect(write=True) as db:
        db.execute("UPDATE jobs SET finished_at=0 WHERE id='retired'")
    store.maintenance()
    response = submit(client, 'contest', 'retired')
    assert response.status_code == 202 and response.json()['data']['status'] == 'cancelled'
    with store.connect() as db:
        assert db.execute('SELECT COUNT(*) FROM jobs').fetchone()[0] == 0


def test_service_credentials_cannot_cancel_another_service(client, settings):
    assert client.delete(f'{PREFIX}/editor/jobs/foreign', headers=headers('contest')).status_code == 401
    with Store(settings).connect() as db:
        assert db.execute('SELECT COUNT(*) FROM job_cancellations').fetchone()[0] == 0


@pytest.mark.parametrize('service,expected', [('editor', 202), ('contest', 202), ('problems', 422)])
def test_opaque_prepare_is_scoped_to_authorized_product_services(client, service, expected):
    contents = b'owned compiler input'
    digest = sha256(contents).hexdigest()
    assert client.put(f'{PREFIX}/{service}/artifacts/{digest}', headers=headers(service), content=contents).status_code == 200
    task = {**bundle_profile(), 'task_type': 'editor-execute-v1', 'runtime': 'runtime',
            'submission': {'submission_id': 'prepare'}, 'input_url': 'artifact://' + digest, 'input_sha256': digest}
    response = submit(client, service, 'prepare', task)
    assert response.status_code == expected, response.text
    if expected == 202:
        assert claim(client, register(client)) == []
        jobs = claim(client, register(client, capabilities=['editor-execute-v1', 'editor-zoj-runtime-v1']))
        assert len(jobs) == 1 and jobs[0]['task_type'] == 'editor-execute-v1'

from hashlib import sha256

from test_shared_judge import (
    AGENT, PREFIX, NODE_SECRET, admin_permissions, client, settings,
    headers, register, claim, status, submit, final,
)
from zoj_judge_formats.catalog import bundle_profile

BATCH = 'editor-tool-batch-v1'
CAPS = ['editor-execute-v1', 'editor-zoj-runtime-v1', BATCH]


def batch(client, name='batch'):
    raw = b'opaque authenticated batch archive'
    checksum = sha256(raw).hexdigest()
    assert client.put(f'{PREFIX}/editor/artifacts/{checksum}', headers=headers('editor'), content=raw).status_code == 200
    value = {**bundle_profile(), 'task_type': BATCH, 'runtime': 'runtime', 'command_count': 4,
             'submission': {'submission_id': name, 'submission_kind': 'editor_execution'},
             'input_url': 'artifact://' + checksum, 'input_sha256': checksum}
    return submit(client, 'editor', name, value)


def test_batch_requires_new_capability_and_uses_one_slot_one_lease(client):
    created=batch(client)
    assert created.status_code==202
    assert created.json()['data']['command_count']==4 and created.json()['data']['kind_label']=='에디터 실행'
    old = register(client, slots=1, capabilities=CAPS[:-1])
    assert claim(client, old) == []
    caps = client.get(f'{PREFIX}/editor/capabilities', headers=headers('editor')).json()['data']
    assert caps['tool_batch_online_nodes'] == 0
    node = register(client, slots=1, capabilities=CAPS)
    caps = client.get(f'{PREFIX}/editor/capabilities', headers=headers('editor')).json()['data']
    assert caps['tool_batch_protocol'] == BATCH and caps['tool_batch_max_children'] == 4
    assert caps['tool_batch_online_nodes'] == 1
    [job] = claim(client, node)
    assert job['task_type'] == BATCH and status(client, 'editor', 'batch').json()['data']['status'] == 'running'
    assert batch(client, 'next').status_code == 202
    assert claim(client, node) == []


def test_batch_result_is_atomic_idempotent_and_cannot_use_grading_result_route(client):
    batch(client)
    node = register(client, slots=1, capabilities=CAPS)
    [job] = claim(client, node)
    auth = {'X-Judge-Node-Secret': NODE_SECRET, 'X-Judge-Lease': job['lease_token']}
    result = {'result': {'format': 'zoj-editor-tool-batch-result-v1', 'operation_id': 'a'*32,
                         'items': [{'operation_id': 'b'*32, 'tool_kind': 'generator', 'result': {'status': 'ok'}}]}}
    route = f"{AGENT}/editor-tasks/{job['judge_job_id']}/result"
    assert final(client, job).status_code == 409
    assert client.post(route, headers=auth, json=result).status_code == 200
    assert client.post(route, headers=auth, json=result).status_code == 200
    changed = {'result': {'items': []}}
    assert client.post(route, headers=auth, json=changed).status_code == 409
    assert status(client, 'editor', 'batch').json()['data']['status'] == 'completed'
    assert status(client, 'contest', 'batch').status_code == 404
    assert claim(client, node) == []


def test_cancel_revokes_the_whole_batch_lease_and_rejects_late_outputs(client):
    batch(client)
    node = register(client, slots=1, capabilities=CAPS)
    [job] = claim(client, node)
    assert client.delete(f'{PREFIX}/editor/jobs/batch', headers=headers('editor')).json()['data']['status'] == 'cancelled'
    auth = {'X-Judge-Node-Secret': NODE_SECRET, 'X-Judge-Lease': job['lease_token']}
    route = f"{AGENT}/editor-tasks/{job['judge_job_id']}/result"
    assert client.post(route, headers=auth, json={'result': {'items': []}}).status_code == 409
    assert client.get(f'{PREFIX}/editor/jobs/batch/result', headers=headers('editor')).status_code == 404


def test_reference_batch_requires_new_capability_and_preserves_native_case_identities(client):
    from test_shared_judge import assignment
    value=assignment()
    value.update(reference_output=True,reference_output_batch=True,collect_all_results=True)
    value['submission']['submission_kind']='editor_verification'
    value['testcases']=[{'display_order':order,'input_text':str(order),'output_text':''} for order in [2,4,6,8]]
    assert submit(client,'editor','reference',value).status_code==202
    old=register(client,slots=1,capabilities=['editor-judge-full-v1','editor-reference-output-v1'])
    assert claim(client,old)==[]
    node=register(client,slots=1,capabilities=['editor-judge-full-v1','editor-reference-output-v1','editor-reference-batch-v1'])
    [job]=claim(client,node)
    assert job['reference_output_batch'] is True
    assert [case['display_order'] for case in job['testcases']]==[2,4,6,8]


import pytest


@pytest.mark.parametrize('mutation',['not_reference','not_full','wrong_owner','five_cases','duplicate','tool_kind','non_boolean','negative_order'])
def test_reference_batch_rejects_non_reference_or_unbounded_assignments(client,mutation):
    from test_shared_judge import assignment
    value=assignment()
    value.update(reference_output=True,reference_output_batch=True,collect_all_results=True)
    value['submission']['submission_kind']='editor_verification'
    if mutation=='not_reference':value['reference_output']=False
    if mutation=='not_full':value['collect_all_results']=False
    if mutation=='wrong_owner':value['submission']['submission_kind']='submission'
    if mutation=='five_cases':value['testcases']=[dict(value['testcases'][0],display_order=i) for i in range(1,6)]
    if mutation=='duplicate':value['testcases']*=2
    if mutation=='tool_kind':value['task_type']=BATCH
    if mutation=='non_boolean':value['reference_output_batch']='true'
    if mutation=='negative_order':value['testcases'][0]['display_order']=-1
    assert submit(client,'editor','invalid-reference',value).status_code==422


def test_batch_does_not_dispatch_to_a_multi_slot_node(client):
    batch(client)
    node=register(client,slots=2,capabilities=CAPS)
    assert claim(client,node)==[]
    caps=client.get(f'{PREFIX}/editor/capabilities',headers=headers('editor')).json()['data']
    assert caps['tool_batch_online_nodes']==0


def test_admin_batch_metadata_is_small_and_does_not_expose_assignment(client):
    from test_shared_judge import ADMIN, assignment
    batch(client)
    value=assignment()
    value.update(reference_output=True,reference_output_batch=True,collect_all_results=True)
    value['submission']['submission_kind']='editor_verification'
    submit(client,'editor','reference-metadata',value)
    jobs=client.get(f'{PREFIX}/admin/stats',headers=ADMIN).json()['data']['services']['editor']['recent_jobs']
    values={job['id']:job for job in jobs}
    assert values['batch']['kind_label']=='에디터 실행' and values['batch']['command_count']==4
    assert values['reference-metadata']['kind_label']=='정답 생성' and values['reference-metadata']['command_count']==1
    assert all('assignment' not in job and 'source_code' not in job for job in jobs)


def test_reference_batch_does_not_dispatch_to_multi_slot_node(client):
    from test_shared_judge import assignment
    value=assignment();value.update(reference_output=True,reference_output_batch=True,collect_all_results=True)
    value['submission']['submission_kind']='editor_verification'
    assert submit(client,'editor','reference-multi-slot',value).status_code==202
    node=register(client,slots=2,capabilities=['editor-reference-batch-v1','editor-reference-output-v1','editor-judge-full-v1'])
    assert claim(client,node)==[]
    caps=client.get(f'{PREFIX}/editor/capabilities',headers=headers('editor')).json()['data']
    assert caps['reference_batch_online_nodes']==0


def test_explicit_false_reference_batch_normalizes_singleton_to_original_path(client):
    from test_shared_judge import assignment
    value=assignment();value.update(reference_output=True,reference_output_batch=False,collect_all_results=True)
    value['submission']['submission_kind']='editor_verification'
    assert submit(client,'editor','reference-disabled',value).status_code==202
    node=register(client,slots=1,capabilities=['editor-reference-output-v1','editor-judge-full-v1'])
    [job]=claim(client,node)
    assert 'reference_output_batch' not in job and len(job['testcases'])==1


def test_disabled_flag_cannot_hide_multi_case_reference_assignment(client):
    from test_shared_judge import assignment
    value=assignment();value.update(reference_output=True,reference_output_batch=False,collect_all_results=True)
    value['submission']['submission_kind']='editor_verification'
    value['testcases']=[dict(value['testcases'][0],display_order=i) for i in [1,2]]
    assert submit(client,'editor','reference-disabled-multi',value).status_code==422

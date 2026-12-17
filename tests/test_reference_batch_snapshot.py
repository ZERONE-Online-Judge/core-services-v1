import hashlib
import io
import json
import zipfile
import pytest
from zoj_judge_formats.catalog import assignment_profile, runtime_profile_id
from zoj_judge_formats.snapshot import assignment_from_snapshot


def snapshot(count,flag=True,reference=True,full=True):
    bodies=[b'int main(){}',b'',b'int main(){return 0;}']
    hashes=[hashlib.sha256(body).hexdigest() for body in bodies]
    manifest={'format':'zoj-editor-judge-v1',**assignment_profile('cpp17'),'operation_id':'a'*32,
        'project_id':'b'*32,'context_hash':'c'*64,'source':{'name':'main.cpp','language':'cpp17','sha256':hashes[0]},
        'time_limit_ms':1000,'memory_limit_mb':128,'reference_output':reference,'reference_output_batch':flag,
        'collect_all_results':full,'testcases':[{'index':i,'input_sha':hashes[1],'answer_sha':hashes[1]} for i in range(1,count+1)],
        'resources':[{'name':'checker.cpp','role':'checker','sha256':hashes[2],
            'source_language':'cpp17','runtime_profile_id':runtime_profile_id('cpp17')}]}
    archive=io.BytesIO()
    with zipfile.ZipFile(archive,'w') as out:
        out.writestr('manifest.json',json.dumps(manifest))
        for sha,body in zip(hashes,bodies):out.writestr('blobs/'+sha,body)
    return archive


def test_reference_batch_snapshot_forces_capability_and_keeps_one_native_assignment():
    assignment,caps=assignment_from_snapshot(snapshot(4),'a'*32,lambda data:hashlib.sha256(data).hexdigest())
    assert assignment['reference_output_batch'] is True
    assert {'editor-reference-output-v1','editor-reference-batch-v1','editor-judge-full-v1'}<=set(caps)
    assert [case['display_order'] for case in assignment['testcases']]==[1,2,3,4]
    assert assignment['problem']['time_limit_ms']==1000


@pytest.mark.parametrize('count,flag,reference,full',[(5,True,True,True),(2,False,True,True),(2,True,False,True),(2,True,True,False)])
def test_only_explicit_bounded_reference_batch_changes_old_one_case_guard(count,flag,reference,full):
    with pytest.raises(ValueError):assignment_from_snapshot(snapshot(count,flag,reference,full),'a'*32,lambda data:'d'*64)


def interactive_snapshot(*, reference=False, count=1, profile=None):
    target = io.BytesIO()
    with zipfile.ZipFile(snapshot(1, flag=False, reference=reference)) as source, zipfile.ZipFile(target, 'w') as out:
        manifest = json.loads(source.read("manifest.json"))
        for name in source.namelist():
            if name != "manifest.json":
                out.writestr(name, source.read(name))
        for i in range(count):
            manifest["resources"].append({**manifest["resources"][0], "role": "interactor",
                "name": f"actor{i}.cpp", "runtime_profile_id": profile or runtime_profile_id("cpp17")})
        out.writestr("manifest.json", json.dumps(manifest))
    target.seek(0)
    return target


def test_paired_judge_requires_a_capable_worker():
    assignment, caps = assignment_from_snapshot(interactive_snapshot(), "a"*32, lambda b: hashlib.sha256(b).hexdigest())
    assert "zoj-judge-interactive-v1" in caps
    assert assignment["package_files"][1]["runtime_profile_id"] == runtime_profile_id("cpp17")
    assert assignment["package_files"][1]["role"] == "interactor"
    _, ordinary = assignment_from_snapshot(interactive_snapshot(count=0), "a"*32, lambda b: hashlib.sha256(b).hexdigest())
    assert "zoj-judge-interactive-v1" not in ordinary


@pytest.mark.parametrize("values", [{"reference": True}, {"count": 2}, {"profile": "bad"}])
def test_invalid_actor_cannot_fall_back_to_standard_io(values):
    with pytest.raises(ValueError):
        assignment_from_snapshot(interactive_snapshot(**values), "a"*32, lambda b: hashlib.sha256(b).hexdigest())

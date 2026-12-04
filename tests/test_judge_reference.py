"""The three public services consume the same measured judge reference."""
import hashlib
import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from zoj_sso.main import create_app
from zoj_sso.settings import Settings

STATIC = Path(__file__).parents[1] / 'zoj_sso' / 'static' / 'zoj-shared' / 'v12'
ORIGINS = {name: f'https://{name}.zoj.kr' for name in ('contest', 'editor', 'problems')}
ASSETS = ('zoj-judge-reference.js', 'zoj-judge-reference.css', 'judge-reference.json')


@pytest.fixture
def browser(tmp_path):
    settings = Settings(_env_file=None, database_path=tmp_path / 'reference.sqlite3',
        public_origin='https://sso.zoj.kr', client_origins=ORIGINS,
        client_secrets={name: name * 12 for name in ORIGINS})
    with TestClient(create_app(settings), base_url='https://sso.zoj.kr') as client:
        yield client


@pytest.mark.parametrize('origin', ORIGINS.values())
@pytest.mark.parametrize('asset', ASSETS)
def test_shared_judge_assets_allow_service_modules_without_credentials(browser, origin, asset):
    response = browser.get('/static/zoj-shared/v12/' + asset, headers={'Origin': origin})
    assert response.status_code == 200
    assert response.headers['Access-Control-Allow-Origin'] == origin
    assert response.headers['Vary'] == 'Origin'
    assert 'Access-Control-Allow-Credentials' not in response.headers
    assert response.headers['Cache-Control'] == 'public, max-age=0, must-revalidate'
    assert response.headers['X-Content-Type-Options'] == 'nosniff'


@pytest.mark.parametrize('asset', ASSETS)
def test_shared_judge_assets_do_not_enable_foreign_modules(browser, asset):
    response = browser.get('/static/zoj-shared/v12/' + asset,
        headers={'Origin': 'https://foreign.example.org'})
    assert response.status_code == 200
    assert 'Access-Control-Allow-Origin' not in response.headers
    assert 'Access-Control-Allow-Credentials' not in response.headers


def test_published_judge_reference_is_single_only_and_reconciled():
    data = json.loads((STATIC / 'judge-reference.json').read_text())
    assert data['schemaVersion'] == 2
    assert data['reportStatus'] == 'complete' and data['measuredAt']
    assert data['benchmark']['kind'] == 'single'
    assert data['hardware']['agentCount'] == 12
    assert data['hardware']['agentVersion'] == '0.3.5'
    assert data['hardware']['judgeClockGhz'] == 2
    assert not data['hardware']['judgeBoostEnabled']
    assert data['runtimeVerification']['passed']
    assert data['runtimeVerification']['compilerRuntimeVersionsUniform']
    assert data['runtimeVerification']['nodeCount'] == 12
    assert len(data['benchmark']['codeCases']) == 68
    assert data['provenance']['kind'] == 'single-only'
    assert data['provenance']['selectedJobs'] == 204
    assert data['provenance']['allExpectedResultsMatched']
    assert data['provenance']['quietIntervalsVerified']
    for case in data['benchmark']['codeCases']:
        assert case['samples'] == 3
        assert case['source']
        assert hashlib.sha256(case['source'].encode()).hexdigest() == case['sourceSha256']
        assert case['observedVerdict'] == case['expectedVerdict']
        assert case['cpuMs']['samples'] == 3
        assert case['cpuMs']['mean'] >= 0
    assert {item['id'] for item in data['runtimes']} == {'c99','cpp17','python311','pypy3','java8','kotlin'}
    assert {item['code'] for item in data['verdicts']} == {'AC','WA','TLE','MLE','OLE','RE','CE','SE'}
    assert {(item['codeCount'], item['samples']) for item in data['additionalMeasurements']} == {(28, 84), (4, 20)}
    for item in data['additionalMeasurements']:
        assert item['url'].startswith('https://contest.zoj.kr/guides/')
        assert item['runtimeMetric'] == 'isolate_cpu_time_ms'
    prohibited = {'phases', 'probes', 'comparison', 'loaded', 'memoryContention', 'queuePolicy',
                  'loadResourceObservation', 'supplementalValidations', 'validationCases',
                  'admissionObservation', 'coreClaimCapacityPolicies', 'throughputPerSecond',
                  'queueMs', 'processingMs', 'totalMs'}
    def check(value):
        if isinstance(value, dict):
            assert not prohibited.intersection(value)
            for child in value.values():
                check(child)
        elif isinstance(value, list):
            for child in value:
                check(child)
    check(data)

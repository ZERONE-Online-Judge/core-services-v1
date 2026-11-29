import time

import httpx
from fastapi.testclient import TestClient

from zoj_admin.main import Settings, create_app
from zoj_sso.settings import Settings as Identity
from zoj_sso.store import connect, digest, initialize


ORIGIN = "https://admin.zoj.kr"
MASTER = "a" * 43
MEMBER = "b" * 43
KEYS = {"contest": "c" * 40, "editor": "e" * 40, "problems": "p" * 40}


def create_identity(tmp_path):
    settings = Identity(_env_file=None, database_path=tmp_path / "identity.sqlite3", client_origins={"admin": ORIGIN, "contest": "https://zoj.kr"})
    initialize(settings.database_path)
    now = int(time.time())
    with connect(settings.database_path, write=True) as db:
        for account_id, name, flag, token in (("master", "Master", 1, MASTER), ("member", "Member", 0, MEMBER)):
            db.execute("INSERT INTO accounts(account_id,email,display_name,is_service_master,created_at) VALUES (?,?,?,?,?)",
                       (account_id, name.lower() + "@example.com", name, flag, now))
            db.execute("INSERT INTO sessions VALUES (?,?,?,?,?,?)", ("sid-" + account_id, account_id, digest(token), now, now + 120, now))
    return settings


def test_independent_services_and_permissions(tmp_path, monkeypatch):
    identity = create_identity(tmp_path)
    settings = Settings(_env_file=None, service_apis={name: f"http://{name}.example.com/api" for name in KEYS}, service_tokens=KEYS,
                        judge_api_url="http://judge.example.com/api", judge_secret="j" * 40)
    calls = []

    def fake(request):
        calls.append(request)
        name = request.url.host.split(".")[0]
        if name == "contest":
            raise httpx.ConnectError("offline", request=request)
        if name == "judge":
            assert request.headers["Authorization"] == "Bearer " + "j" * 40
            return httpx.Response(200, json={"data": {"paused": True}})
        assert request.headers["Authorization"] == "Bearer " + KEYS[name]
        return httpx.Response(200, json={"data": {"service": name, "summary": {"submissions": 5}}})

    original = httpx.AsyncClient
    monkeypatch.setattr(httpx, "AsyncClient", lambda **kwargs: original(transport=httpx.MockTransport(fake), **kwargs))
    with TestClient(create_app(settings, identity)) as client:
        assert client.get("/api/admin/session").status_code == 401
        client.cookies.set("zoj_identity", MEMBER)
        assert client.get("/api/admin/overview").status_code == 403
        assert not calls
        client.cookies.set("zoj_identity", MASTER)
        overview = client.get("/api/admin/overview").json()["data"]["services"]
        assert {row["id"]: row["status"] for row in overview} == {"contest": "offline", "editor": "online", "problems": "online"}
        assert client.put("/api/admin/judge/queues/problems", json={"paused": True}).status_code == 403
        accepted = client.put("/api/admin/judge/queues/problems", json={"paused": True}, headers={"Origin": ORIGIN})
        assert accepted.status_code == 200 and b'"paused":true' in calls[-1].content
        assert client.post("/api/admin/logout", headers={"Origin": ORIGIN}).status_code == 200
        client.cookies.set("zoj_identity", MASTER)
        assert client.get("/api/admin/session").status_code == 401


def test_allowlisted_contest_operations_keep_actor_and_body(tmp_path, monkeypatch):
    settings = Settings(_env_file=None, service_apis={"contest": "http://contest.example.com/api"}, service_tokens={"contest": KEYS["contest"]})
    calls = []

    def fake(request):
        calls.append(request)
        assert request.headers["Authorization"] == "Bearer " + KEYS["contest"]
        assert request.headers["X-Core-Admin-Session"] == MASTER
        assert "Cookie" not in request.headers
        return httpx.Response(200, json={"data": {"deleted": True}, "page": {"next_cursor": "test"}})

    original = httpx.AsyncClient
    monkeypatch.setattr(httpx, "AsyncClient", lambda **kwargs: original(transport=httpx.MockTransport(fake), **kwargs))
    with TestClient(create_app(settings, create_identity(tmp_path))) as client:
        client.cookies.set("zoj_identity", MASTER)
        assert client.get("/api/admin/contest/internal/secrets").status_code == 404
        assert not calls
        assert client.get("/api/admin/contest/contests").json()["page"]["next_cursor"] == "test"
        result = client.request("DELETE", "/api/admin/contest/contests/event-1", json={"confirm_title": "Test"}, headers={"Origin": ORIGIN})
        assert result.status_code == 200
        assert len(calls) == 2 and b'"confirm_title":"Test"' in calls[-1].content

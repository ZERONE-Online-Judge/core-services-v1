"""Browser-facing management API for the independent ZOJ services."""
import asyncio
import json
import sqlite3
import re
import time
from datetime import datetime, timezone
from typing import Annotated, Literal
from urllib.parse import urlsplit

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.responses import JSONResponse
from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from zoj_sso.settings import Settings as IdentitySettings
from zoj_sso.store import account_data, connect, digest, session_for_token


SERVICES = ("contest", "editor", "problems")
Service = Literal["contest", "editor", "problems"]
COOKIE = "zoj_identity"
ID = r"[a-zA-Z0-9_-]{1,80}"
MAX_BODY = 1024 * 1024

CONTEST_PATHS = {
    "GET": re.compile(
        rf"(?:dashboard|users(?:/detail)?|contests(?:/{ID}/divisions)?|service-managers|service-notices|"
        rf"contact-inquiries|audit-logs|access-logs|access-log-stats|mail-usage|mail-queue|mail-logs(?:/{ID}/preview)?|"
        rf"judge/(?:dashboard|nodes/{ID}/logs|submissions(?:/{ID}(?:/status:wait)?)?|editor-jobs(?:/{ID})?))"
    ),
    "POST": re.compile(rf"(?:contests(?:/{ID}/(?:divisions|operators))?|service-notices|contact-inquiries/{ID}/answer)"),
    "PATCH": re.compile(rf"(?:service-notices/{ID}|judge/nodes/{ID}/workloads)"),
    "DELETE": re.compile(rf"(?:contests/{ID}|service-notices/{ID})"),
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="ADMIN_", env_file=".env", extra="ignore")
    service_apis: dict[str, str] = Field(default_factory=dict)
    service_tokens: dict[str, SecretStr] = Field(default_factory=dict)
    judge_api_url: str | None = None
    judge_secret: SecretStr | None = None
    timeout_seconds: float = Field(default=4, ge=0.5, le=30)

    @model_validator(mode="after")
    def validate_endpoints(self):
        if set(self.service_apis) - set(SERVICES) or set(self.service_tokens) - set(SERVICES):
            raise ValueError("Unknown Core Admin upstream")
        urls = [*self.service_apis.values(), *([self.judge_api_url] if self.judge_api_url else [])]
        for address in urls:
            url = urlsplit(address)
            if (
                url.scheme not in {"http", "https"} or not url.hostname or url.username or url.password
                or url.query or url.fragment or url.path.rstrip("/") != "/api"
            ):
                raise ValueError("Core Admin upstream URLs must end in /api")
        tokens = [value.get_secret_value() for value in self.service_tokens.values()]
        if self.judge_secret:
            tokens.append(self.judge_secret.get_secret_value())
        if any(len(token) < 32 for token in tokens) or len(tokens) != len(set(tokens)):
            raise ValueError("Use a distinct secret of at least 32 characters per Core Admin upstream")
        return self


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def create_app(settings: Settings | None = None, identity: IdentitySettings | None = None):
    settings = settings or Settings()
    identity = identity or IdentitySettings()
    app = FastAPI(title="ZOJ Admin", docs_url=None, redoc_url=None, openapi_url=None)
    admin_origin = identity.client_origins.get("admin")

    @app.middleware("http")
    async def private_responses(request: Request, call_next):
        response = await call_next(request)
        response.headers["Cache-Control"] = "private, no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    def master(request: Request):
        token = request.cookies.get(COOKIE)
        if not token or not re.fullmatch(r"[A-Za-z0-9_-]{30,128}", token):
            raise HTTPException(401, "ZOJ 로그인이 필요합니다.")
        try:
            with connect(identity.database_path) as db:
                account = session_for_token(db, token, int(time.time()))
        except (OSError, sqlite3.Error):
            raise HTTPException(503, "공통 계정 서비스를 확인할 수 없습니다.") from None
        if not account:
            raise HTTPException(401, "로그인 세션이 만료되었습니다.")
        if not account["is_service_master"]:
            raise HTTPException(403, "서비스 마스터만 접근할 수 있습니다.")
        if request.method not in {"GET", "HEAD"} and (not admin_origin or request.headers.get("origin") != admin_origin):
            raise HTTPException(403, "허용되지 않은 관리자 요청입니다.")
        return account_data(account)

    async def upstream(method, url, *, headers=None, params=None, content=None):
        try:
            async with httpx.AsyncClient(timeout=settings.timeout_seconds, follow_redirects=False, trust_env=False) as client:
                result = await client.request(method, url, headers=headers, params=params, content=content)
            document = result.json()
        except (httpx.HTTPError, ValueError):
            raise HTTPException(503, "서비스에 연결할 수 없습니다.") from None
        if not isinstance(document, dict) or result.is_redirect or result.status_code >= 500:
            raise HTTPException(503, "서비스 응답을 확인할 수 없습니다.")
        return JSONResponse(document, status_code=result.status_code)

    def endpoint(service):
        address = settings.service_apis.get(service)
        key = settings.service_tokens.get(service)
        if not address or not key:
            raise HTTPException(503, "서비스 연결이 설정되지 않았습니다.")
        return address.rstrip("/"), key.get_secret_value()

    async def service_data(service, days):
        base = {"id": service, "status": "unconfigured", "checked_at": timestamp()}
        if service not in settings.service_apis or service not in settings.service_tokens:
            return base
        address, key = endpoint(service)
        try:
            result = await upstream("GET", address + "/internal/core-admin/overview",
                                    headers={"Authorization": f"Bearer {key}"}, params={"days": days})
            data = json.loads(result.body).get("data")
            if result.status_code != 200 or not isinstance(data, dict) or data.get("service") != service:
                raise ValueError
            keys = ("generated_at", "window_days", "summary", "breakdowns", "series", "recent")
            return {**base, **{key: data[key] for key in keys if key in data}, "status": "online"}
        except (HTTPException, ValueError):
            return {**base, "status": "offline"}

    async def request_body(request):
        if request.method in {"GET", "HEAD"}:
            return None
        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > MAX_BODY:
                raise HTTPException(413, "요청 본문이 너무 큽니다.")
        return bytes(body)

    @app.get("/health")
    @app.get("/api/health")
    def health():
        return {"data": {"service": "zoj-admin", "status": "ok"}}

    @app.get("/api/admin/session")
    def session(account=Depends(master)):
        return {"data": account}

    @app.post("/api/admin/logout")
    def logout(request: Request, response: Response, _account=Depends(master)):
        with connect(identity.database_path, write=True) as db:
            db.execute("DELETE FROM sessions WHERE token_hash = ?", (digest(request.cookies[COOKIE]),))
        response.delete_cookie(COOKIE, path="/", domain=identity.cookie_domain, httponly=True,
                               secure=identity.env == "production", samesite="lax")
        return {"data": {"revoked": True}}

    @app.get("/api/admin/overview")
    async def overview(days: Annotated[int, Query(ge=1, le=31)] = 14, _account=Depends(master)):
        values = await asyncio.gather(*(service_data(service, days) for service in SERVICES))
        return {"data": {"generated_at": timestamp(), "services": values}}

    @app.get("/api/admin/services/{service}")
    async def service_overview(service: Service, days: Annotated[int, Query(ge=1, le=31)] = 14, _account=Depends(master)):
        return {"data": await service_data(service, days)}

    async def judge_proxy(method, suffix, request):
        if not settings.judge_api_url or not settings.judge_secret:
            raise HTTPException(503, "공용 채점 관리 연결이 설정되지 않았습니다.")
        return await upstream(method, settings.judge_api_url.rstrip("/") + "/judge/v1/admin" + suffix,
                              headers={"Authorization": f"Bearer {settings.judge_secret.get_secret_value()}",
                                       "Content-Type": "application/json"}, content=await request_body(request))

    @app.get("/api/admin/judge")
    async def judge(request: Request, _account=Depends(master)):
        return await judge_proxy("GET", "/stats", request)

    @app.put("/api/admin/judge/queues/{service}")
    async def queue(service: Service, request: Request, _account=Depends(master)):
        return await judge_proxy("PUT", f"/queues/{service}", request)

    @app.put("/api/admin/judge/nodes/{node_id}")
    async def node(node_id: str, request: Request, _account=Depends(master)):
        if not re.fullmatch(ID, node_id):
            raise HTTPException(404, "채점기를 찾을 수 없습니다.")
        return await judge_proxy("PUT", f"/nodes/{node_id}", request)

    @app.delete("/api/admin/judge/{service}/jobs/{job_id}")
    async def cancel_job(service: Service, job_id: str, request: Request, _account=Depends(master)):
        if not re.fullmatch(ID, job_id):
            raise HTTPException(404, "채점 작업을 찾을 수 없습니다.")
        return await judge_proxy("DELETE", f"/{service}/jobs/{job_id}", request)

    async def product_proxy(service, suffix, request, actor):
        address, key = endpoint(service)
        return await upstream(request.method, address + "/internal/core-admin/" + suffix,
                              headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json",
                                       "X-Core-Admin-Actor": actor["account_id"]},
                              params=list(request.query_params.multi_items()), content=await request_body(request))

    @app.get("/api/admin/problems/reviews")
    async def reviews(request: Request, actor=Depends(master)):
        return await product_proxy("problems", "reviews", request, actor)

    @app.api_route("/api/admin/problems/reviews/{problem_id}", methods=["GET", "POST"])
    async def review(problem_id: str, request: Request, actor=Depends(master)):
        if not re.fullmatch(ID, problem_id):
            raise HTTPException(404, "공개 요청을 찾을 수 없습니다.")
        return await product_proxy("problems", f"reviews/{problem_id}", request, actor)

    @app.get("/api/admin/editor/{resource}")
    async def editor(resource: Literal["projects", "jobs"], request: Request, actor=Depends(master)):
        return await product_proxy("editor", resource, request, actor)

    @app.get("/api/admin/editor/{resource}/{resource_id}")
    async def editor_detail(resource: Literal["projects", "jobs"], resource_id: str, request: Request, actor=Depends(master)):
        if not re.fullmatch(ID, resource_id):
            raise HTTPException(404, "Editor 항목을 찾을 수 없습니다.")
        return await product_proxy("editor", f"{resource}/{resource_id}", request, actor)

    @app.api_route("/api/admin/contest/{relative:path}", methods=list(CONTEST_PATHS))
    async def contest(relative: str, request: Request, _account=Depends(master)):
        if not CONTEST_PATHS[request.method].fullmatch(relative):
            raise HTTPException(404, "관리자 메뉴를 찾을 수 없습니다.")
        address, key = endpoint("contest")
        return await upstream(request.method, address + "/admin/" + relative,
                              headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json",
                                       "X-Core-Admin-Session": request.cookies[COOKIE]},
                              params=list(request.query_params.multi_items()), content=await request_body(request))

    return app


app = create_app()

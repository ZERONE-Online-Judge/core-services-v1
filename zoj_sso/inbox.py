"""Merge the current user's live service feeds. No second store of messages or permissions."""
import asyncio
import logging
import time
from typing import Literal

import httpx
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from .inbox_protocol import InboxRequest

Source = Literal["problems", "contest", "editor"]
SOURCES = ("problems", "contest", "editor")
PAGE_SIZE = 20


class Change(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    account_id: str = Field(min_length=1, max_length=64)
    source: Source
    action: Literal["read", "unread", "dismiss", "delete", "read-all"]
    notification_id: str = Field(default="", max_length=100)


class Notice(BaseModel):
    id: str
    type: str
    title: str
    body: str
    reason: str = ""
    context: str = ""
    href: str
    created_at: int
    read: bool
    dismissed: bool


class Page(BaseModel):
    items: list[Notice]
    unread_count: int
    total_count: int


def transport():
    return httpx.AsyncClient(timeout=httpx.Timeout(3, connect=1.5), trust_env=False,
                             limits=httpx.Limits(max_connections=96, max_keepalive_connections=32))


async def fetch(client, settings, account, source, **params):
    secret = settings.client_secrets.get(source)
    origin = settings.client_origins.get(source)
    if not origin or not secret:
        return None
    query = InboxRequest(
        account_id=account["account_id"], issued_at=int(time.time()),
        email=(account["membership_email"] or account["email"]) if source == "contest" else "",
        **params,
    )
    path = "/problems-api/services/inbox" if source == "problems" else "/api/internal/inbox"
    headers = {"X-ZOJ-Inbox": query.signature(source, secret)}
    if source == "editor":
        headers["X-Editor-Request"] = "1"
    try:
        # Construct the request directly: never merge browser or connection-pool cookies.
        request = httpx.Request("POST", origin + path,
                                json=query.model_dump(), headers=headers)
        async with asyncio.timeout(6 if query.action == "stats" else 3):
            response = await client.send(request, follow_redirects=False)
        data = response.raise_for_status().json()
        if query.action == "list":
            return Page.model_validate(data)
        expected = "rating" if query.action == "stats" else "updated_count"
        if isinstance(data, dict) and expected in data:
            return data
    except (httpx.HTTPError, TimeoutError, ValidationError, ValueError) as error:
        logging.getLogger(__name__).warning("Inbox %s %s: %s", source, query.action, type(error).__name__)
    return None


async def listing(client, settings, account, offsets):
    sources = [s for s in SOURCES if s in settings.client_origins and s in settings.client_secrets]
    responses = await asyncio.gather(*(fetch(client, settings, account, source,
                                              offset=offsets[source], limit=PAGE_SIZE) for source in sources))
    failed, items, unread = [], [], {}
    has_more = False
    for source, page in zip(sources, responses):
        if page is None:
            failed.append(source)
            continue
        unread[source] = page.unread_count
        has_more |= page.total_count > offsets[source] + len(page.items)
        origin = settings.client_origins[source]
        for item in page.items:
            path = item.href
            if not path.startswith("/") or path.startswith("//") or "\\" in path:
                path = "/"
            items.append({**item.model_dump(), "source": source, "href": origin + path})
    # Stable sorting preserves the source's tie-breaker even on a page boundary.
    items.sort(key=lambda item: item["created_at"], reverse=True)
    shown = items[:PAGE_SIZE]
    following = offsets.copy()
    for item in shown:
        following[item["source"]] += 1
    return {"signed_in": True, "account_id": account["account_id"], "email": account["email"],
            "items": shown, "unavailable": failed, "unread": unread, "unread_count": sum(unread.values()),
            "next": following if shown and (has_more or len(items) > PAGE_SIZE) else None}

"""Build anonymous metadata independently of user page loads. Serve only known images."""

import hashlib
import json
import logging
import os
import re
import shutil
import threading
import time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import unquote_plus, urlsplit
from xml.sax.saxutils import escape

from art import render
from catalog import HOSTS, collect

OUT = Path(os.environ.get("SHARE_DIR", "/out"))
SNAPSHOT = OUT / "live"
TTL = 900
CURRENT = {}
LEGACY = {}
UPDATED = 0
log = logging.getLogger("cards")


def path_key(host, path):
    return hashlib.sha256((host + path.rstrip("/")).encode()).hexdigest()


def record(rows):
    cards = {}
    paths = defaultdict(dict)
    urls = defaultdict(set)
    for c in rows:
        host = HOSTS[c.service]
        parts = urlsplit(c.path)
        key = path_key(host, parts.path)
        digest = c.digest
        query = unquote_plus(parts.query)
        if query in paths[key]:
            raise ValueError("Duplicate public route " + parts.path)
        paths[key][query] = c.head()
        cards[digest] = c
        if c.index and c.url:
            urls[host].add(c.url)
    return cards, paths, urls


def write_discovery(dest, urls):
    for host in HOSTS.values():
        entries = sorted(urls.get(host, set()))
        if not entries:
            (dest / (host + ".txt")).write_text("User-agent: *\nDisallow: /\nAllow: /_zoj/cards/\n")
            continue
        robots = (
            "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /problems-api/\n"
            "Disallow: /minio/\nDisallow: /minio-console/\nDisallow: /operator/\n"
            "Disallow: /admin/\n"
            f"\nSitemap: https://{host}/sitemap.xml\n"
        )
        (dest / (host + ".txt")).write_text(robots)
        xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        xml += "".join(f"  <url><loc>{escape(url)}</loc></url>\n" for url in entries)
        (dest / (host + ".xml")).write_text(xml + "</urlset>\n")


def refresh(rows):
    global CURRENT, UPDATED, LEGACY
    now = int(time.time())
    cards, paths, urls = record(rows)
    if not cards:
        raise ValueError("Empty snapshot")
    if CURRENT.keys() != cards.keys() or not SNAPSHOT.exists():
        # Previously shared article URLs can still request the unbadged
        # digest. Resolve them to the new art only while the problem is public.
        legacy = {replace(c, tier="").digest: c for c in cards.values() if c.tier}
        dest = OUT / f"snapshot-{time.time_ns()}"
        dest.mkdir()
        for key, variants in paths.items():
            (dest / key).write_text(json.dumps(variants, ensure_ascii=False))
        write_discovery(dest, urls)
        (dest / "fresh").write_text(str(now + TTL))
        tmp = OUT / "pending"
        tmp.unlink(missing_ok=True)
        tmp.symlink_to(dest.name)
        tmp.replace(SNAPSHOT)
        LEGACY = legacy
        for other in OUT.glob("snapshot-*"):
            if other != dest and other.is_dir() and not other.is_symlink():
                shutil.rmtree(other, ignore_errors=True)
    else:
        tmp = SNAPSHOT / "update"
        tmp.write_text(str(now + TTL))
        tmp.replace(SNAPSHOT / "fresh")
    CURRENT, UPDATED = cards, now
    print(f"Ready: {len(cards)} cards, {sum(map(len, urls.values()))} discoverable URLs", flush=True)


def update():
    while True:
        try:
            refresh(collect())
            time.sleep(300)
        except Exception:
            log.exception("Could not refresh public records")
            time.sleep(45)


@lru_cache(maxsize=256)
def jpeg(c):
    return render(c)


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if time.time() - UPDATED > TTL:
            return self.send_error(503)
        if self.path == "/health":
            data = b"OK"
        else:
            m = re.fullmatch(r"/_zoj/cards/([0-9a-f]{32})\.jpg", self.path)
            c = (CURRENT.get(m[1]) or LEGACY.get(m[1])) if m else None
            if not c or HOSTS[c.service] != self.headers.get("Host"):
                return self.send_error(404)
            data = jpeg(c)
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg" if self.path != "/health" else "text/plain")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "public, max-age=300, must-revalidate")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    do_HEAD = do_GET

    def log_message(self, *args):
        pass


class Pool(HTTPServer):
    request_queue_size = 64
    pool = ThreadPoolExecutor(max_workers=3)

    def process_request(self, request, client):
        request.settimeout(5)
        self.pool.submit(super().process_request, request, client)


if __name__ == "__main__":
    threading.Thread(target=update, daemon=True).start()
    Pool(("0.0.0.0", 8098), Handler).serve_forever()

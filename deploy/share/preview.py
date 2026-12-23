"""Local catalogue review. The only data source is an anonymous catalogue export."""

import json
import re
import sys
from collections import Counter
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from art import LOGO, render
from catalog import HOSTS, SERVICES, Card, group_pages

SAMPLE = "demo-group"
DEMO = next(x for x in group_pages(SAMPLE, "토요일 알고리즘 스터디", "") if x.section == "그룹 초대")
FEATURED = [
    ("home", "/"),
    ("contest", "2026 HEPC"),
    ("problems", "/problems/612"),
    ("problems", "/problems/groups?scope=invitations"),
    ("problems", DEMO.path),
    ("contest", "한양대학교 ERICA 2026 컴퓨터학부 학술대회"),
    ("problems", "01단계 · 입력과 출력"),
    ("problems", "/problems/1?view=questions"),
    ("problems", "/problems/1?view=statistics"),
    ("contest", "/contests"),
    ("editor", "/"),
    ("sso", "/login"),
    ("admin", "/"),
]


def rank(c):
    for i, (service, match) in enumerate(FEATURED):
        if c.service == service and (c.path == match or c.title == match and (not c.category or c.index)):
            return i
    return 100


def describe(c):
    cat = c.category or SERVICES[c.service]
    demo = c == DEMO
    if demo:
        cat = "그룹"
    return {
        "title": c.heading,
        "desc": c.desc,
        "cat": cat,
        "service": SERVICES[c.service],
        "url": c.url if not demo else "",
        "image": c.digest,
        "source": c.image if not demo else "",
        "path": "공개 그룹 초대 예시" if demo else unquote(c.path),
        "demo": demo,
    }


@lru_cache(maxsize=120)
def picture(digest):
    return render(CARDS[digest])


class Gallery(BaseHTTPRequestHandler):
    def do_GET(self):
        target = urlsplit(self.path)
        mime = "text/html; charset=utf-8"
        if target.path == "/":
            data = Path(__file__).with_name("gallery.html").read_bytes()
        elif target.path == "/logo.png":
            mime = "image/png"
            data = LOGO.read_bytes()
        elif target.path == "/cards":
            mime = "application/json"
            args = {k: v[0][:180] for k, v in parse_qs(target.query, max_num_fields=12).items()}
            cat = args.get("cat")
            term = args.get("q", "").strip().casefold()
            eligible = [v for v, s in RECORDS if not term or term in s]
            counts = Counter(x["cat"] for x in eligible)
            if cat == "추천":
                rows = [v for v in eligible if v["image"] in PRIORITY]
            else:
                rows = [v for v in eligible if not cat or v["cat"] == cat]
            counts["추천"] = sum(v["image"] in PRIORITY for v in eligible)
            page = min(
                max(1, int(args.get("page", "1")) if args.get("page", "1").isdecimal() else 1),
                max(1, (len(rows) + 14) // 15),
            )
            data = json.dumps(
                {
                    "cards": rows[15 * (page - 1) : 15 * page],
                    "page": page,
                    "total": len(rows),
                    "available": len(eligible),
                    "counts": counts,
                },
                ensure_ascii=False,
            ).encode()
        elif (m := re.fullmatch("/image/([a-f0-9]{32})", target.path)) and m[1] in CARDS:
            data = picture(m[1])
            mime = "image/jpeg"
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "private,max-age=1800" if mime.startswith("image") else "no-store")
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    entries = [Card(**x) for x in json.loads(Path(sys.argv[1]).read_text())] + [DEMO]
    CARDS = {c.digest: c for c in sorted(entries, key=rank)}
    PRIORITY = {k for k, c in CARDS.items() if rank(c) < 100}
    RECORDS = [
        (
            describe(c),
            " ".join(
                [c.heading, c.desc, c.detail, c.category, HOSTS[c.service] + unquote(c.path)]
            ).casefold(),
        )
        for c in CARDS.values()
    ]
    ThreadingHTTPServer(("0.0.0.0", int(sys.argv[2])), Gallery).serve_forever()

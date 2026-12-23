"""Public-only catalogue. No cookies, author identities, invite tokens or arbitrary URLs."""

import hashlib
import json
import re
import urllib.request
from dataclasses import asdict, dataclass
from datetime import datetime, timedelta, timezone
from html import escape
from pathlib import Path
from urllib.parse import urlencode, urlsplit

SERVICES = {
    "home": "홈",
    "contest": "대회",
    "problems": "문제집",
    "editor": "에디터",
    "sso": "통합 계정",
    "admin": "관리자",
}
HOSTS = {key: ("zoj.kr" if key == "home" else key + ".zoj.kr") for key in SERVICES}
SOURCE = Path(__file__).parent
VERSION = "4"
KST = timezone(timedelta(hours=9))


def clean(value, limit=120):
    value = re.sub(r"[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]", " ", str(value or ""))
    value = " ".join(value.split())
    return value if len(value) <= limit else value[: limit - 1] + "…"


@dataclass(frozen=True)
class Card:
    service: str
    path: str
    title: str
    desc: str
    section: str = ""
    detail: str = ""
    index: bool = False
    category: str = ""
    tier: str = ""

    @property
    def url(self):
        if ":id" in self.path:
            return ""
        return "https://" + HOSTS[self.service] + self.path

    @property
    def heading(self):
        if self.service == "home" and self.title == "ZOJ":
            return "ZOJ"
        suffix = "ZOJ" if self.service == "home" else "ZOJ " + SERVICES[self.service]
        section = self.section if self.section != SERVICES[self.service] else ""
        if not section and self.title == SERVICES[self.service]:
            return suffix
        return " · ".join(filter(None, (self.title, section, suffix)))

    @property
    def digest(self):
        values = asdict(self)
        if not self.tier:
            values.pop("tier")
        return hashlib.sha256((VERSION + json.dumps(values, sort_keys=True)).encode()).hexdigest()[:32]

    @property
    def image(self):
        return "https://" + HOSTS[self.service] + "/_zoj/cards/" + self.digest + ".jpg"

    def head(self):
        values = {
            "description": self.desc,
            "robots": "index, follow, max-image-preview:large" if self.index else "noindex, nofollow",
            "og:type": "website",
            "og:locale": "ko_KR",
            "og:site_name": "ZOJ",
            "og:title": self.heading,
            "og:description": self.desc,
            "og:url": self.url,
            "og:image": self.image,
            "og:image:secure_url": self.image,
            "og:image:type": "image/jpeg",
            "og:image:width": "1200",
            "og:image:height": "630",
            "og:image:alt": self.heading,
            "twitter:card": "summary_large_image",
            "twitter:title": self.heading,
            "twitter:description": self.desc,
            "twitter:image": self.image,
            "twitter:image:alt": self.heading,
        }
        tags = ["<title>" + escape(self.heading) + "</title>"]
        if self.service == "contest" and self.url:
            values["zoj-share-path"] = urlsplit(self.url).path
        if self.url:
            tags.append(f'<link rel="canonical" href="{escape(self.url)}">')
        for name, value in values.items():
            attr = "property" if name.startswith("og:") else "name"
            if value:
                tags.append(f'<meta {attr}="{name}" content="{escape(value)}">')
        return "\n".join(tags)


def static_pages():
    for line in (SOURCE / "pages.txt").read_text().splitlines():
        if not line or line.startswith("#"):
            continue
        if line.startswith("["):
            service = line[1:-1]
            continue
        path, title, desc = line.split("|")
        yield Card(service, path.lstrip("!"), title, desc, index=not path.startswith("!"))
    for key, label in [
        ("number_desc", "번호가 큰 문제"),
        ("difficulty_asc", "난이도 낮은 순"),
        ("difficulty_desc", "난이도 높은 순"),
        ("oldest", "먼저 공개된 문제"),
        ("latest", "최근 공개 문제"),
        ("popular", "인기 문제"),
        ("least_popular", "숨은 문제"),
        ("most_missed", "오답이 많은 문제"),
        ("least_missed", "오답이 적은 문제"),
    ]:
        yield Card(
            "problems",
            "/problems?sort=" + key,
            label,
            f"전체 문제에서 {label} 목록을 살펴보고 다음 도전을 골라 보세요.",
        )
    for key, label in [
        ("submissions", "제출 수"),
        ("accepted", "정답 수"),
        ("solved", "맞힌 사람 수"),
        ("acceptance_rate", "정답 비율"),
        ("attempted", "시도 인원"),
        ("solve_rate", "해결률"),
    ]:
        for suffix, order in [("asc", "오름차순"), ("desc", "내림차순")]:
            yield Card(
                "problems",
                f"/problems?sort={key}_{suffix}",
                f"{label} {order}",
                f"문제별 {label} 기준으로 정렬한 전체 문제 목록입니다.",
            )
    yield Card(
        "problems",
        "/problems/workbooks?sort=popular",
        "인기 문제셋",
        "많은 사람이 즐겨찾는 문제셋을 만나 보세요.",
    )
    for key, name, text in [
        ("overview", "문제 개요", "채점 방식과 시간, 메모리 제한을 설정합니다."),
        ("statements", "지문", "언어별 지문과 입력, 출력, 예제를 작성합니다."),
        ("files", "파일과 리소스", "문제에 필요한 파일과 이미지를 관리합니다."),
        ("checker", "출력 검사기", "제출한 프로그램의 출력을 판정하는 규칙을 작성합니다."),
        ("validator", "입력 검증기", "입력 형식과 제한 조건을 검사합니다."),
        ("interactor", "인터랙터", "참가자 프로그램과 주고받을 내용을 설정합니다."),
        ("tests", "테스트와 생성 스크립트", "테스트 데이터를 만들고 입력을 검증합니다."),
        ("solutions", "풀이", "정답과 의도한 오답을 등록합니다."),
        ("verification-single", "단일 검증", "선택한 풀이의 예상 판정을 확인합니다."),
        ("verification", "전체 검증", "등록한 풀이와 전체 테스트를 대조합니다."),
        ("invocations", "실행 결과", "테스트별 판정과 자원 사용량을 확인합니다."),
        ("stress", "스트레스 테스트", "기준 풀이와 비교해 반례를 찾습니다."),
        ("review", "문제 미리보기", "참가자에게 표시될 문제를 확인합니다."),
        ("issues", "이슈", "협업 중 발견한 문제와 수정 의견을 기록합니다."),
        ("access", "협업 권한", "문제에 참여할 사용자와 역할을 설정합니다."),
        ("revisions", "리비전", "저장한 버전과 변경 사항을 확인합니다."),
        ("materials", "공개 자료", "배포할 풀이와 첨부 자료를 관리합니다."),
        ("packages", "패키지", "검증한 문제를 내보내고 배포를 준비합니다."),
    ]:
        yield Card("editor", "/problems/:id/" + key, name, text, category="출제 작업")
    for key, name in [
        ("settings", "기본 설정"),
        ("guide", "참가 안내"),
        ("operators", "운영진"),
        ("notices", "공지사항"),
        ("board", "게시판"),
        ("participants", "참가자"),
        ("problems", "문제 구성"),
        ("problem-review", "문제 검토"),
        ("submissions", "제출 관리"),
        ("scoreboard", "순위표"),
        ("scoreboard/presentation", "순위 발표"),
        ("audit-logs", "작업 기록"),
    ]:
        yield Card(
            "contest",
            "/operator/contests/:id/" + key,
            name,
            "대회 운영진을 위한 " + name + " 화면입니다.",
            "대회 운영",
        )
    for key, name in [
        ("statement", "지문"),
        ("judge", "채점 자료"),
        ("history", "수정 이력"),
        ("requests", "수정 요청"),
    ]:
        yield Card(
            "admin",
            "/problems/manage/:id?tab=" + key,
            name,
            "공개 문제의 " + name + " 정보를 확인합니다.",
            "문제 관리",
        )
    yield from group_pages(":id", "학습 그룹", "그룹의 문제셋과 연습 일정을 확인하세요.")


def group_pages(gid, title, description):
    base = "/problems/groups/" + gid
    public = gid != ":id"
    yield Card(
        "problems",
        base,
        title,
        description or "함께 풀 문제와 연습 일정을 확인하세요.",
        "그룹",
        index=public,
        category="그룹",
    )
    if public:
        yield Card(
            "problems",
            "/problems/groups?scope=invitations&group=" + gid,
            title,
            f"‘{title}’ 그룹에서 초대했습니다. 초대받은 계정으로 로그인해 확인하세요.",
            "그룹 초대",
            "받은 초대 확인하기",
            category="그룹",
        )
    for key, name, desc in [
        ("practice", "연습", "예정된 연습과 지난 연습을 확인하세요."),
        ("progress", "진행 현황", "함께 푸는 문제셋의 진행 상황을 살펴보세요."),
        ("board", "게시판", "그룹 공지와 멤버들의 이야기를 확인하세요."),
        ("members", "멤버", "함께하는 멤버를 확인하세요."),
        ("settings", "그룹 설정", "그룹 정보와 참여 권한을 관리하세요."),
    ]:
        yield Card("problems", base + "?tab=" + key, title, desc, name, category="그룹")


def safe_id(value):
    value = str(value)
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", value):
        raise ValueError("Invalid resource id")
    return value


def fetch(service, path):
    # Only fixed anonymous APIs, never a full URL supplied by the request.
    with urllib.request.urlopen("https://" + HOSTS[service] + path, timeout=10) as r:
        return json.load(r)


def listing(endpoint, limit=50):
    offset = 0
    while True:
        page = fetch("problems", f"/problems-api/{endpoint}?limit={limit}&offset={offset}")
        yield from page["items"]
        offset += len(page["items"])
        if offset >= page["total"] or not page["items"]:
            break


def icon_label(value, provisional):
    if not value:
        return "임시" if provisional else "미정"
    name, _, rank = clean(value).partition(" ")
    names = {
        "bronze": "브론즈",
        "silver": "실버",
        "gold": "골드",
        "platinum": "플래티넘",
        "diamond": "다이아",
        "다이아몬드": "다이아",
        "ruby": "루비",
        "master": "마스터",
    }
    name = names.get(name.lower(), name)
    if name not in names.values():
        return "미정"
    levels = ["I", "II", "III", "IV", "V"]
    if rank in ("1", "2", "3", "4", "5"):
        rank = levels[int(rank) - 1]
    return name + (" " + rank.upper() if rank.upper() in levels else "") + (" (임시)" if provisional else "")


def problem_pages(p):
    number = str(int(p["id"]))
    title = clean(p["title"])
    code = f"문제 {number.zfill(5)}"
    base = "/problems/" + number
    badge = icon_label(p.get("difficulty"), p.get("difficulty_provisional"))
    tier = clean(p.get("difficulty")) or "난이도 미정"
    if p.get("difficulty_provisional") and p.get("difficulty"):
        tier += " (임시)"
    details = [tier, f"{p['time_limit_ms'] / 1000:g}초", f"{p['memory_limit_mb']:,} MB"]
    if p["interactive"]:
        details.append("인터랙티브")
    if p["score_mode"] == "ioi":
        details.append("부분 점수")
    info = "  ·  ".join(details)
    source = clean(p.get("source_label"), 64)
    yield Card(
        "problems",
        base,
        title,
        " · ".join(filter(None, [source, info])),
        code,
        info,
        True,
        "개별 문제",
        tier=badge,
    )
    for view, label, desc in [
        ("mine", "내 제출", "이전 풀이와 제출 결과를 확인하세요."),
        ("status", "채점 현황", "제출된 풀이의 판정과 기록을 살펴보세요."),
        ("questions", "질문", "질문을 찾아보고 풀이 중 막힌 부분을 물어보세요."),
        ("statistics", "풀이 통계", "언어별 제출과 채점 결과의 분포를 살펴보세요."),
        ("submit", "코드 제출", "풀이를 작성하고 예제 테스트를 실행하세요."),
    ]:
        yield Card(
            "problems",
            base + "?view=" + view,
            title,
            code + " · " + desc,
            code + " · " + label,
            info,
            category="문제 탭",
            tier=badge,
        )


def contest_pages(c):
    cid = safe_id(c["contest_id"])
    path = "/contests/" + cid
    title = clean(c["title"])
    org = clean(c.get("organization_name") or c.get("organizer_name"), 90)
    at = datetime.fromisoformat(c["start_at"]).astimezone(KST)
    date = at.strftime("%Y. %m. %d.  %H:%M KST")
    detail = " · ".join(filter(None, [org, date]))
    yield Card("contest", path, title, detail, "대회", org or date, True, "개별 대회")
    for part, name, desc in [
        ("intro", "대회 소개", "대회 일정과 참가 안내를 살펴보세요."),
        ("problems", "대회 문제", "문제 목록과 각 문제의 제한 조건을 확인하세요."),
        ("me", "내 참가 정보", "참가 신청과 팀 정보를 확인하세요."),
        ("submissions", "제출 현황", "제출한 코드의 판정과 실행 기록을 확인하세요."),
        ("scoreboard", "순위표", "참가 팀별 순위와 문제별 결과를 확인하세요."),
        ("board", "대회 게시판", "대회 공지와 질의응답을 확인하세요."),
    ]:
        yield Card(
            "contest",
            path + "/" + part,
            title,
            " · ".join(filter(None, [org, desc])),
            name,
            org or date,
            category="대회 탭",
        )
    if c.get("status") != "ended" or c.get("problem_access_after_end") != "public":
        return
    try:
        rows = fetch("contest", "/api" + path + "/problems")["data"]
    except OSError:
        return
    for item in rows:
        if item.get("contest_id") != cid:
            continue
        target = path + "/problems/" + safe_id(item["problem_id"])
        name = clean(item["problem_code"] + ". " + item["title"])
        for suffix, label in [
            ("", "대회 문제"),
            ("/statement", "문제 지문"),
            ("/submit", "코드 제출"),
            ("/editorial", "해설"),
        ]:
            yield Card(
                "contest", target + suffix, name, f"{title} · {label}", label, title, category="대회 문제"
            )


def collect():
    yield from static_pages()
    for item in fetch("contest", "/api/public/service-notices")["data"]:
        yield Card(
            "home",
            "/notices/" + safe_id(item["service_notice_id"]),
            clean(item["title"]),
            clean(item.get("summary")) or "ZOJ에서 알려드립니다.",
            "공지사항",
            index=True,
        )
    for c in fetch("contest", "/api/public/contests")["data"]:
        if c.get("visibility") == "public":
            yield from contest_pages(c)
    for w in listing("workbooks"):
        if w.get("is_public") and w.get("visibility") == "public":
            count = f"{w['problem_count']}문제"
            yield Card(
                "problems",
                "/problems/workbooks/" + safe_id(w["id"]),
                clean(w["title"]),
                clean(w["description"]) or "문제셋을 열어 수록된 문제를 풀어 보세요.",
                "문제셋 · " + count,
                index=True,
                category="개별 문제셋",
            )
    for g in listing("groups"):
        if g["visibility"] == "public":
            yield from group_pages(safe_id(g["id"]), clean(g["name"]), clean(g["description"]))
    for post in listing("community/posts", 20):
        if post.get("title") and post.get("id"):
            yield Card(
                "problems",
                "/problems/community/" + safe_id(post["id"]),
                clean(post["title"]),
                "ZOJ 문제집 커뮤니티에서 이야기를 나눠 보세요.",
                "커뮤니티",
                category="게시글",
            )
    steps = fetch("problems", "/problems-api/workbook-steps")["items"]
    for chapter in dict.fromkeys(w["chapter"] for w in steps):
        rows = [w for w in steps if w["chapter"] == chapter]
        count = sum(w["problem_count"] for w in rows)
        yield Card(
            "problems",
            "/problems/steps?" + urlencode({"chapter": chapter}),
            clean(chapter),
            f"{len(rows)}단계 · {count}문제 · 앞 단계부터 차례대로 도전하세요.",
            "단계별로 풀기",
            category="단계별로 풀기",
        )
    topics = fetch("problems", "/problems-api/algorithm-topics")["items"]
    for section in dict.fromkeys(t["section"] for t in topics):
        rows = [t for t in topics if t["section"] == section]
        yield Card(
            "problems",
            "/problems/algorithms?" + urlencode({"section": section}),
            clean(section),
            f"{len(rows)}개 주제 중 연습할 알고리즘을 선택하세요.",
            "알고리즘별로 풀기",
            category="학습 주제",
        )
    for t in topics:
        url = "/problems?" + urlencode({"topic": safe_id(t["id"]), "sort": "difficulty_asc"})
        yield Card(
            "problems",
            url,
            clean(t["title"]),
            clean(t["description"]),
            f"{t['section']} · {t['problem_count']}문제",
            category="학습 주제",
        )
    for a in fetch("problems", "/problems-api/problem-algorithms"):
        yield Card(
            "problems",
            "/problems?" + urlencode({"algorithm": safe_id(a["id"])}),
            clean(a["label"]) + " 문제",
            "같은 알고리즘으로 풀 수 있는 문제를 모아 연습해 보세요.",
            "알고리즘별로 풀기",
            category="알고리즘",
        )
    for p in listing("problems", 100):
        yield from problem_pages(p)

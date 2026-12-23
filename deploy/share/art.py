"""1200x630 social cards. Render only records from the public catalogue."""

import json
import math
from functools import lru_cache
from io import BytesIO

from PIL import Image, ImageDraw, ImageFont

from catalog import HOSTS, SERVICES, SOURCE

INK = "#121731"
PALETTES = {
    "home": ("#4840cd", "#dcddff", "#5146dd", "code"),
    "problems": ("#4052cd", "#dfe7ff", "#4354db", "book"),
    "contest": ("#a45212", "#ffe8b6", "#ffac28", "cup"),
    "editor": ("#096d65", "#c5f5e4", "#109d86", "code"),
    "admin": ("#334778", "#dfebfe", "#5576c2", "bars"),
    "sso": ("#6334b3", "#ebdefe", "#894be2", "key"),
    "group": ("#086c71", "#c5f2ed", "#0aa7ac", "people"),
    "invite": ("#9a3360", "#ffe1ea", "#e34e80", "mail"),
    "set": ("#683bbe", "#e8defc", "#8b5cec", "stack"),
}
LOGO = SOURCE / "logo.png"
if not LOGO.exists():
    LOGO = SOURCE.parents[1] / "zoj_sso/static/logo.png"


@lru_cache(maxsize=90)
def face(size, bold=True):
    file = "Bold" if bold else "Regular"
    return ImageFont.truetype(f"/usr/share/fonts/opentype/noto/NotoSansCJK-{file}.ttc", size, index=1)


@lru_cache(maxsize=8192)
def measure(word, size, bold):
    return face(size, bold).getlength(word)


def fit(text, width, bold=True):
    # Keep whole words even for narrow Korean card previews. Try one line
    # before wrapping, then choose the most balanced two-line split.
    words = text.split()
    sizes = (72, 68, 64, 60, 56, 52, 48, 44, 40, 36, 32, 28, 24, 20) if bold else (29, 27, 25, 23, 21, 19)
    candidate = None
    for size in sizes:
        gap = measure(" ", size, bold)
        widths = [measure(w, size, bold) for w in words]
        total = sum(widths) + gap * (len(words) - 1)
        if total <= width:
            return size, [" ".join(words)]
        if candidate and size < 54:
            return candidate
        if candidate:
            continue
        left = 0
        best = width + 1
        for i, w in enumerate(widths[:-1]):
            left += w + (gap if i else 0)
            right = total - left - gap
            if max(left, right) <= width and abs(left - right) < best:
                best = abs(left - right)
                candidate = (size, [" ".join(words[: i + 1]), " ".join(words[i + 1 :])])
        if candidate and (size <= 54 or not bold):
            return candidate
    if candidate:
        return candidate
    # For unusually long text keep the complete title in the metadata.
    # Never break an unspaced name or URL in the middle.
    kept = []
    for word in words:
        if measure(" ".join(kept + [word]) + " …", size, bold) > width:
            break
        kept.append(word)
    return size, [" ".join(kept + ["…"])]


def palette(c):
    if c.section == "그룹 초대" or "scope=invitations" in c.path:
        return "invite"
    if c.path.startswith("/problems/groups"):
        return "group"
    if c.path.startswith("/problems/workbooks") or c.category == "알고리즘":
        return "set"
    return c.service


def emblem(icon, accent):
    # Original line art on a hexagonal medallion. Supersample the geometry.
    layer = Image.new("RGBA", (1200, 1200))
    d = ImageDraw.Draw(layer)

    def p(x, y):
        return (600 + x * 3, 600 + y * 3)

    def disk(x, y, r, fill):
        d.ellipse([p(x - r, y - r), p(x + r, y + r)], fill)

    def path(*xy, w=11, color="white"):
        d.line([p(*q) for q in xy], color, width=w * 3, joint="curve")
        for x, y in xy:
            disk(x, y, w / 2, color)

    def hexagon(r, y=0):
        return [p(math.cos(k * math.pi / 3) * r, math.sin(k * math.pi / 3) * r + y) for k in range(6)]

    d.polygon(hexagon(155, 13), INK)
    d.polygon(hexagon(155), accent)
    d.polygon(
        [p(-155, 0), p(-77, 134), p(77, 134), p(155, 0), p(35, 50)],
        tuple(round(v * 0.92) for v in bytes.fromhex(accent[1:])),
    )
    d.line(hexagon(140) + [hexagon(140)[0]], "#ffffff65", 4)
    if icon == "cup":
        path((-50, -53), (-80, -53), (-76, -22), (-58, -5), (-39, 0))
        path((50, -53), (80, -53), (76, -22), (58, -5), (39, 0))
        path((0, 28), (0, 62))
        path((-40, 67), (40, 67))
        d.rounded_rectangle([p(-54, -76), p(54, 32)], radius=152, fill="white")
        d.rectangle([p(-54, -76), p(54, -28)], "white")
        path((-61, -76), (61, -76))
        d.polygon(
            [
                p(math.sin(i * math.pi / 5) * r, -26 - math.cos(i * math.pi / 5) * r)
                for i, r in enumerate([26, 12] * 5)
            ],
            accent,
        )
    elif icon == "code":
        path((-36, -43), (-82, 0), (-36, 43))
        path((36, -43), (82, 0), (36, 43))
        path((16, -68), (-16, 68))
    elif icon == "bars":
        for x, y in [(-57, 4), (-4, -48), (49, -20)]:
            d.rounded_rectangle([p(x - 14, y), p(x + 14, 60)], radius=14, fill="white")
        path((-71, -36), (-25, -76), (24, -54), (65, -80), w=8)
    elif icon == "key":
        disk(-30, -26, 51, "white")
        disk(-30, -26, 27, accent)
        path((9, 13), (70, 74), w=21)
        path((51, 55), (72, 34), w=17)
    elif icon == "people":
        for x, y in [(-48, -19), (48, -19), (0, -46)]:
            disk(x, y, 25, "white")
            d.rounded_rectangle([p(x - 35, y + 34), p(x + 35, y + 84)], radius=70, fill="white")
        disk(0, -33, 39, accent)
        disk(0, -33, 27, "white")
        d.rounded_rectangle([p(-54, 3), p(54, 75)], radius=91, fill=accent)
        d.rounded_rectangle([p(-40, 14), p(40, 67)], radius=75, fill="white")
    elif icon == "mail":
        d.rounded_rectangle([p(-84, -48), p(84, 67)], radius=40, fill="white")
        path((-82, -34), (0, 22), (82, -34), color=accent, w=9)
        disk(60, -51, 40, accent)
        disk(60, -51, 30, "white")
        path((60, -65), (60, -37), w=8, color=accent)
        path((46, -51), (74, -51), w=8, color=accent)
    elif icon == "stack":
        for y in [40, 5, -30]:
            path((-78, y), (0, y + 36), (78, y))
        d.polygon([p(-82, -30), p(0, -68), p(82, -30), p(0, 8)], "white")
    else:
        for k in [-1, 1]:
            d.polygon(
                [p(6 * k, -48), p(k * 38, -62), p(k * 80, -62), p(k * 80, 48), p(38 * k, 48), p(6 * k, 63)],
                "white",
            )
            for y in [-26, -3, 20]:
                path((26 * k, y), (57 * k, y - 5), w=6, color=accent)
    return layer.resize((400, 400), Image.Resampling.LANCZOS)


@lru_cache(maxsize=10)
def background(kind):
    _dark, pale, accent, icon = PALETTES[kind]
    bg = Image.new("RGB", (1200, 630), "#fafbff")
    d = ImageDraw.Draw(bg)
    d.ellipse((770, -131, 1660, 761), fill=pale)
    for r in (183, 241, 298):
        d.ellipse((992 - r, 315 - r, 992 + r, 315 + r), outline="white", width=3)
    for x, y in [(835, 128), (1130, 435), (1118, 110), (855, 516), (1101, 530)]:
        d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=accent)
    for x, y, r in [(1119, 155, 22), (806, 389, 14), (946, 102, 10), (975, 543, 17)]:
        d.polygon(
            [
                (x - r, y),
                (x - 4, y - 4),
                (x, y - r),
                (x + 4, y - 4),
                (x + r, y),
                (x + 4, y + 4),
                (x, y + r),
                (x - 4, y + 4),
            ],
            accent,
        )
    badge = emblem(icon, accent)
    bg.paste(badge, (792, 115), badge)
    logo = Image.open(LOGO).convert("RGBA").resize((62, 54), Image.Resampling.LANCZOS)
    bg.paste(logo, (65, 54), logo)
    d.text((140, 80), "ZOJ", INK, face(42), anchor="lm", stroke_width=1)
    return bg


TIER_LABELS = json.loads((SOURCE / "tiers.json").read_text())
ATLAS = Image.open(SOURCE / "tiers.png").convert("RGBA")


@lru_cache(maxsize=192)
def shield(label, side):
    i = TIER_LABELS.index(label) if label in TIER_LABELS else 0
    x, y = i % 10 * 160, i // 10 * 160
    return ATLAS.crop((x, y, x + 160, y + 160)).resize((side, side), Image.Resampling.LANCZOS)


def title_rows(c):
    return fit(c.title, 570 if c.tier else 675)


def render(c):
    kind = palette(c)
    dark, pale, _accent, _icon = PALETTES[kind]
    img = background(kind).copy()
    d = ImageDraw.Draw(img)
    service = SERVICES[c.service] if c.service != "home" else "홈"
    d.line((250, 65, 250, 98), fill="#ccd1e1", width=2)
    d.text((274, 80), service, INK, face(29), anchor="lm")
    section = (
        c.section
        or {
            "home": "HOME",
            "problems": "PROBLEMS",
            "contest": "CONTEST",
            "editor": "EDITOR",
            "admin": "ADMIN",
            "sso": "ACCOUNT",
        }[c.service]
    )
    f = face(24)
    d.rounded_rectangle((66, 159, 106 + f.getlength(section), 209), radius=15, fill=pale)
    d.text((86, 182), section, dark, f, anchor="lm")
    size, rows = title_rows(c)
    y = 307 if len(rows) == 1 else 309 - round(size * 0.61)
    start = 63
    if c.tier:
        side = max(88, round(size * 1.52))
        emblem = shield(c.tier, side)
        img.paste(emblem, (100 - side // 2, y - side // 2 + 2), emblem)
        start = 100 + round(side * 0.47) + 12
    for row in rows:
        d.text((start, y), row, INK, face(size), anchor="lm", stroke_width=1)
        y += round(1.21 * size)
    size, rows = fit(c.detail or c.desc, 677, False)
    for i, row in enumerate(rows):
        d.text((67, 438 + i * 40), row, "#414963", face(size, False), anchor="lm")
    d.line((67, 521, 711, 521), fill="#dce0ee", width=2)
    d.text((67, 565), HOSTS[c.service], dark, face(24), anchor="lm")
    d.line([(656, 566), (704, 566)], width=4, fill=dark)
    d.line([(691, 553), (705, 566), (691, 579)], width=4, fill=dark)
    out = BytesIO()
    img.save(out, "JPEG", quality=91, subsampling=0)
    return out.getvalue()

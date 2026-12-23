"""Run offline with the card renderer dependencies installed."""

import unittest
from dataclasses import replace
from io import BytesIO

from PIL import Image

from art import TIER_LABELS, fit, render, shield
from catalog import Card, icon_label, problem_pages
from service import path_key, record


class CardChecks(unittest.TestCase):
    def test_problem_and_tabs(self):
        problem = {
            "id": 612,
            "title": "A & B",
            "difficulty": "플래티넘 III",
            "difficulty_provisional": True,
            "time_limit_ms": 1000,
            "memory_limit_mb": 1024,
            "interactive": False,
            "score_mode": "icpc",
        }
        pages = list(problem_pages(problem))
        main = pages[0]
        self.assertEqual(main.heading, "A & B · 문제 00612 · ZOJ 문제집")
        self.assertIn("플래티넘 III (임시)", main.desc)
        cards, paths, urls = record(pages)
        host = "problems.zoj.kr"
        self.assertEqual(urls[host], {main.url})
        self.assertEqual(len(cards), 6)
        variants = paths[path_key(host, main.path)]
        for page in pages:
            self.assertEqual(page.tier, "플래티넘 III (임시)")
            self.assertNotEqual(page.image, replace(page, tier="").image)
            head = variants[page.path.partition("?")[2]]
            self.assertIn('property="og:title" content="A &amp; B · 문제 00612', head)
            self.assertIn(f'property="og:description" content="{page.desc}"', head)
            self.assertIn(f'property="og:image" content="{page.image}"', head)
            self.assertIn(f'name="twitter:image" content="{page.image}"', head)
        with Image.open(BytesIO(render(main))) as image:
            self.assertEqual(image.size, (1200, 630))
            self.assertEqual(image.format, "JPEG")

    def test_all_badges(self):
        for label in TIER_LABELS:
            self.assertIsNotNone(shield(label, 88).getbbox(), label)
        self.assertEqual(icon_label("platinum 3", True), "플래티넘 III (임시)")
        self.assertEqual(icon_label("브론즈 V", False), "브론즈 V")
        self.assertEqual(icon_label(None, False), "미정")

    def test_invitation_wrap(self):
        title = "그룹 초대가 도착했습니다"
        for width in (570, 675):
            _, lines = fit(title, width)
            self.assertEqual(" ".join(lines), title)
        private = Card("problems", "/problems/groups/:id", title, "초대를 확인하세요.")
        self.assertNotIn("og:url", private.head())
        self.assertNotIn(":id", private.head())


if __name__ == "__main__":
    unittest.main()

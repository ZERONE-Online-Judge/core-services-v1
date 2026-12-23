"""Build the shared icon atlas from a sibling Problems checkout and Chromium."""

import json
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).parent
info = json.loads(subprocess.check_output(["node", root / "export-tiers.cjs", sys.argv[1]]))
labels = info["labels"]
assert len(set(labels)) == len(labels)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[2], headless=True)
    page = browser.new_page(viewport={"width": 1600, "height": 160 * ((len(labels) + 9) // 10)})
    page.set_content(info["html"])
    assert page.locator(".zoj-tier").count() == len(labels)
    page.screenshot(path=root / "tiers.png", omit_background=True)
    browser.close()
(root / "tiers.json").write_text(json.dumps(labels, ensure_ascii=False, indent=2) + "\n")

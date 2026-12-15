"""Publish the same native header, account, footer and contact assets to each web build."""
from hashlib import sha256
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
SHARED = Path("zoj-shared/v13")


def version_header(web, assets):
    # Some frontends serve shared scripts with a one-year immutable cache.
    index = web / "index.html"
    text = index.read_text(encoding="utf-8")
    for name in ("zoj-navigation.css", "zoj-navigation.js", "zoj-header-account.js"):
        version = sha256((assets / SHARED / name).read_bytes()).hexdigest()[:12]
        url = f"/assets/{SHARED.as_posix()}/{name}"
        text = re.sub(re.escape(url) + r'(?:\?v=[0-9a-f]+)?(?=")', f"{url}?v={version}", text)
    index.write_text(text, encoding="utf-8")


def main():
    for service in ("main", "editor", "judge", "admin", "problems"):
        web = ROOT.parent / f"{service}_frontend_v1"
        assets = web / ("dist" if service == "main" else "public") / "assets"
        if not (assets / "zoj-shared").is_dir():
            raise FileNotFoundError(assets)
        shutil.copytree(ROOT / "zoj_sso/static" / SHARED, assets / SHARED, dirs_exist_ok=True)
        if service in {"main", "editor", "judge", "problems"}:
            source = web / ("source/legacy" if service == "main" else "src")
            for filename in ("ServiceHelp.tsx", "ServiceHelp.css"):
                shutil.copyfile(ROOT / "tools/site_ui" / filename, source / filename)
        if service in {"editor", "judge", "problems"}:
            # Co-locate the styles with the home route so Vite versions its CSS.
            shutil.copyfile(ROOT / "tools/service-home.css", web / "src/service-home.css")
        if service != "main":
            version_header(web, assets)


if __name__ == "__main__":
    main()

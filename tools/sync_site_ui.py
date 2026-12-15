"""Publish the same native header, account, footer and contact assets to each web build."""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
SHARED = Path("zoj-shared/v13")


def main():
    for service in ("main", "editor", "judge", "admin", "problems"):
        web = ROOT.parent / f"{service}_frontend_v1"
        assets = web / ("dist" if service == "main" else "public") / "assets"
        if not (assets / "zoj-shared").is_dir():
            raise FileNotFoundError(assets)
        shutil.copytree(ROOT / "zoj_sso/static" / SHARED, assets / SHARED, dirs_exist_ok=True)


if __name__ == "__main__":
    main()

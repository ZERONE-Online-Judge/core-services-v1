"""Sync the private inbox request contract to independently deployed services."""
import argparse
from pathlib import Path

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    source = (root / "zoj_sso/inbox_protocol.py").read_bytes()
    for service in ["editor_backend_v1/app", "judge_backend_v1/app", "problems_backend_v1/problems_service"]:
        target = root.parent / service / "inbox_protocol.py"
        if args.check:
            if target.read_bytes() != source:
                raise SystemExit(f"Stale protocol in {target}")
        else:
            target.write_bytes(source)

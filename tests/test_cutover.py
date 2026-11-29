import json
import os
import subprocess
import sys

import pytest


@pytest.fixture
def configuration():
    return {
        "SSO_ENV": "production",
        "SSO_PUBLIC_ORIGIN": "https://sso.zoj.kr",
        "SSO_COOKIE_DOMAIN": ".zoj.kr",
        "SSO_SIGNING_KEY": "s" * 40,
        "SSO_CLIENT_ORIGINS": json.dumps(
            {name: f"https://{name}.zoj.kr" for name in ("contest", "editor", "admin")}
        ),
        "SSO_CLIENT_SECRETS": json.dumps({"contest": "c" * 40, "editor": "e" * 40}),
        "SSO_ADMIN_CLIENT_SECRET": "a" * 40,
        "SSO_SMTP_HOST": "smtp.example.org",
        "SSO_SMTP_FROM_EMAIL": "noreply@example.org",
        "JUDGE_PUBLIC_ORIGIN": "https://judge.zoj.kr",
        "JUDGE_CLIENT_SECRETS": json.dumps({"contest": "z" * 40, "editor": "r" * 40}),
        "JUDGE_ADMIN_SECRET": "j" * 40,
        "JUDGE_NODE_SECRETS": json.dumps({"runner": "n" * 40}),
    }


def check(tmp_path, settings, scope=None):
    config = tmp_path / ".env"
    config.write_text("".join(f"{key}={value}\n" for key, value in settings.items()))
    command = [sys.executable, "-m", "tools.check_cutover", "--env-file", str(config)]
    if scope:
        command.extend(["--scope", scope])
    environment = {key: value for key, value in os.environ.items() if not key.startswith(("SSO_", "JUDGE_"))}
    return subprocess.run(command, env=environment, capture_output=True, text=True)


def test_sso_release_does_not_require_judge_agents(tmp_path, configuration):
    assert check(tmp_path, configuration).returncode == 0
    del configuration["JUDGE_NODE_SECRETS"]

    assert check(tmp_path, configuration, "sso").returncode == 0
    assert "JUDGE_NODE_SECRETS" in check(tmp_path, configuration, "judge").stderr
    full = check(tmp_path, configuration)
    assert full.returncode != 0
    assert "JUDGE_NODE_SECRETS" in full.stderr

    configuration["JUDGE_NODE_SECRETS"] = "invalid-json"
    assert check(tmp_path, configuration, "sso").returncode == 0
    assert check(tmp_path, configuration, "judge").returncode != 0


def test_release_scope_still_checks_its_credentials_and_transport(tmp_path, configuration):
    del configuration["SSO_SMTP_HOST"]
    assert check(tmp_path, configuration, "judge").returncode == 0
    assert "mail provider" in check(tmp_path, configuration, "sso").stderr

    configuration["JUDGE_PUBLIC_ORIGIN"] = "http://judge.zoj.kr"
    configuration["JUDGE_CLIENT_SECRETS"] = json.dumps({"contest": "z" * 40})
    judge = check(tmp_path, configuration, "judge")
    assert judge.returncode != 0
    assert "JUDGE_PUBLIC_ORIGIN" in judge.stderr
    assert "JUDGE_CLIENT_SECRETS" in judge.stderr
    assert "z" * 40 not in judge.stderr

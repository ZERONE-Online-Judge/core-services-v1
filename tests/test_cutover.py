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


def check(tmp_path, settings, scope=None, *, services=None, active_environment=None):
    config = tmp_path / ".env"
    config.write_text("".join(f"{key}={value}\n" for key, value in settings.items()))
    command = [sys.executable, "-m", "tools.check_cutover", "--env-file", str(config)]
    if scope:
        command.extend(["--scope", scope])
    if services is not None:
        command.extend(["--services", *services])
    environment = {key: value for key, value in os.environ.items()
                   if not key.startswith(("SSO_", "JUDGE_")) and key != "CORE_ACTIVE_SERVICES"}
    if active_environment is not None:
        environment["CORE_ACTIVE_SERVICES"] = active_environment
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


def enable_problems(configuration):
    for key, value in (
        ("SSO_CLIENT_ORIGINS", "https://problems.zoj.kr"),
        ("SSO_CLIENT_SECRETS", "p" * 40),
        ("JUDGE_CLIENT_SECRETS", "b" * 40),
    ):
        configuration[key] = json.dumps({**json.loads(configuration[key]), "problems": value})


def test_legacy_default_remains_two_services(tmp_path, configuration):
    passed = check(tmp_path, configuration)
    assert passed.returncode == 0 and "contest, editor." in passed.stdout
    enable_problems(configuration)
    unexpected = check(tmp_path, configuration)
    assert unexpected.returncode == 1 and "SSO_CLIENT_ORIGINS" in unexpected.stderr


@pytest.mark.parametrize("scope", [None, "sso", "judge"])
def test_active_problems_registry_is_checked_in_every_release_scope(tmp_path, configuration, scope):
    configuration["CORE_ACTIVE_SERVICES"] = "contest, editor, problems"
    enable_problems(configuration)
    passed = check(tmp_path, configuration, scope)
    assert passed.returncode == 0 and "contest, editor, problems." in passed.stdout
    del_key = "JUDGE_CLIENT_SECRETS" if scope == "judge" else "SSO_CLIENT_SECRETS"
    configuration[del_key] = json.dumps({key: value for key, value in json.loads(configuration[del_key]).items() if key != "problems"})
    failed = check(tmp_path, configuration, scope)
    assert failed.returncode == 1
    assert del_key in failed.stderr or (scope != "judge" and "SSO settings failed validation" in failed.stderr)
    assert "p" * 40 not in failed.stderr and "b" * 40 not in failed.stderr


@pytest.mark.parametrize("value", ["", " ", ",", "contest,", "contest,,editor", "unknown", "contest,PRIVATE-INPUT-SECRET"])
def test_invalid_or_empty_active_services_fail_without_echoing_input(tmp_path, configuration, value):
    configuration["CORE_ACTIVE_SERVICES"] = value
    result = check(tmp_path, configuration)
    assert result.returncode == 1 and "CORE_ACTIVE_SERVICES" in result.stderr
    assert "PRIVATE-INPUT-SECRET" not in result.stderr


def test_explicit_cli_overrides_environment_and_environment_overrides_file(tmp_path, configuration):
    configuration["CORE_ACTIVE_SERVICES"] = "invalid-file-value"
    passed = check(tmp_path, configuration, active_environment="contest,editor")
    assert passed.returncode == 0
    explicit = check(tmp_path, configuration, services=["contest", "editor"], active_environment="invalid-environment-value")
    assert explicit.returncode == 0
    assert "invalid-" not in explicit.stdout + explicit.stderr
    enable_problems(configuration)
    three = check(tmp_path, configuration, services=["contest", "editor", "problems"])
    assert three.returncode == 0

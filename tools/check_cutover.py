"""Validate production Core settings before changing any service routes."""

import argparse
from pathlib import Path
from urllib.parse import urlsplit

from pydantic import ValidationError
from pydantic_settings import SettingsError

from zoj_judge.settings import SERVICES, Settings as JudgeSettings
from zoj_sso.mail import configured as mail_configured
from zoj_sso.settings import Settings as IdentitySettings


def cutover_errors(identity, judge, services):
    errors = []
    if identity.env != "production":
        errors.append("Set SSO_ENV=production.")
    if urlsplit(judge.public_origin).scheme != "https":
        errors.append("Set JUDGE_PUBLIC_ORIGIN to the HTTPS origin reachable by agents.")
    if not mail_configured(identity):
        errors.append("Configure the shared mail provider's endpoint and sender credentials.")

    registries = (
        ("SSO_CLIENT_ORIGINS", identity.client_origins, services | {"admin"}),
        ("SSO_CLIENT_SECRETS", identity.client_secrets, services),
        ("JUDGE_CLIENT_SECRETS", judge.client_secrets, services),
    )
    for name, values, expected in registries:
        if set(values) != expected:
            errors.append(f"{name} must have these entries: {', '.join(sorted(expected))}.")
    if not identity.admin_client_secret:
        errors.append("Set SSO_ADMIN_CLIENT_SECRET for the separate Admin backend.")
    if not judge.admin_secret:
        errors.append("Set JUDGE_ADMIN_SECRET for the separate Admin backend.")
    if not judge.node_secrets:
        errors.append("Provision at least one agent name and secret in JUDGE_NODE_SECRETS.")
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--env-file", type=Path, help="Load a local environment file outside Compose.")
    parser.add_argument("--services", nargs="+", choices=SERVICES, default=["contest", "editor"])
    options = parser.parse_args()
    if options.env_file is not None and not options.env_file.is_file():
        parser.error("The selected environment file does not exist.")

    settings = []
    errors = []
    for name, model in (("SSO", IdentitySettings), ("Judge", JudgeSettings)):
        try:
            settings.append(model(_env_file=options.env_file))
        except (ValidationError, SettingsError):
            # Runtime validation errors may include input values containing secrets.
            errors.append(f"{name} settings failed validation. Check values against .env.example.")
    if not errors:
        errors.extend(cutover_errors(*settings, set(options.services)))
    if errors:
        parser.exit(1, "\n".join(errors) + "\n")
    print(f"Core configuration passes for {', '.join(sorted(set(options.services)))}.")


if __name__ == "__main__":
    main()

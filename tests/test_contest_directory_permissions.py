"""Only the authenticated Contest directory receives live contest grants."""

import pytest

from test_service_operators import (
    SERVICE_KEYS, admin, create_user, master, service, system,
)
from zoj_sso.store import connect


@pytest.mark.parametrize("lookup", ["email", "handle", "account_id"])
def test_contest_directory_scopes_are_filtered_live_and_client_bound(system, lookup):
    browser, settings = system
    _, master_token = master(browser, settings)
    email, handle = "directory-operator@example.org", "directory_op"
    account_id, _ = create_user(browser, email, handle)
    path = {"email": "accounts/by-email", "handle": "accounts/by-handle",
            "account_id": f"accounts/{account_id}"}[lookup]
    body = {lookup: {"email": email, "handle": handle, "account_id": account_id}[lookup]} if lookup != "account_id" else {}

    def directory(client="contest"):
        response = service(browser, client, path, **body)
        assert response.status_code == 200, response.text
        return response.json()["data"]

    assert directory()["permissions"] == []
    assert admin(browser, f"operators/{account_id}/set", master_token,
                 permissions=["contest.update", "contest.admin.view", "users.update", "mail.logs.view"]).status_code == 200
    identity = directory()
    assert identity["permissions"] == ["contest.admin.view", "contest.update"]
    assert identity["can_access_admin"] is True
    assert identity["is_service_master"] is False
    for client in ("editor", "problems"):
        assert "permissions" not in directory(client)
    rejected = browser.post(f"/api/services/contest/{path}", json=body,
                            headers={"Authorization": "Bearer " + SERVICE_KEYS["editor"]})
    assert rejected.status_code == 401
    assert admin(browser, f"operators/{account_id}/set", master_token,
                 permissions=["users.update"]).status_code == 200
    identity = directory()
    assert identity["can_access_admin"] is True and identity["permissions"] == []
    assert admin(browser, f"operators/{account_id}/remove", master_token).status_code == 200
    assert directory()["permissions"] == []


def test_contest_directory_returns_no_grants_for_suspended_or_unregistered_accounts(system):
    browser, settings = system
    _, token = master(browser, settings)
    account_id, _ = create_user(browser, "directory-suspended@example.org", "directory_stop")
    assert admin(browser, f"operators/{account_id}/set", token, permissions=["contest.update"]).status_code == 200
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET suspended_at = 1, suspension_reason = 'fixture' WHERE account_id = ?", (account_id,))
    identity = service(browser, "contest", "accounts/by-email", email="directory-suspended@example.org").json()["data"]
    assert identity["suspended"] is True and identity["permissions"] == []
    with connect(settings.database_path, write=True) as db:
        db.execute("UPDATE accounts SET suspended_at = NULL, handle = NULL WHERE account_id = ?", (account_id,))
    identity = service(browser, "contest", "accounts/by-email", email="directory-suspended@example.org").json()["data"]
    assert identity["permissions"] == []


def test_contest_directory_alias_preserves_canonical_identity_with_live_grants(system):
    browser, settings = system
    account_id, _ = master(browser, settings)
    with connect(settings.database_path, write=True) as db:
        db.execute("INSERT INTO account_email_aliases(email,account_id) VALUES (?,?)", ("old-master@example.org", account_id))
    result = service(browser, "contest", "accounts/by-email", email="old-master@example.org").json()["data"]
    assert result["account_id"] == account_id
    assert result["is_service_master"] is True
    assert "contest.update" in result["permissions"]
    assert all(permission.startswith("contest.") for permission in result["permissions"])

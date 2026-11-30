"""WebAuthn options and verification use the established py_webauthn library."""

import json
import secrets
from collections.abc import Mapping

from webauthn import (
    base64url_to_bytes,
    generate_authentication_options,
    generate_registration_options,
    options_to_json,
    verify_authentication_response,
    verify_registration_response,
)
from webauthn.helpers import bytes_to_base64url, parse_client_data_json
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    AuthenticatorTransport,
    PublicKeyCredentialDescriptor,
    ResidentKeyRequirement,
    UserVerificationRequirement,
)

from .store import connect, digest


def passkey_rows(db, account_id):
    return db.execute(
        "SELECT * FROM passkeys WHERE account_id = ? ORDER BY created_at, name",
        (account_id,),
    ).fetchall()


def list_credentials(db, account_id):
    return [
        {"id": row["credential_id"], "name": row["name"], "last_used_at": row["last_used_at"]}
        for row in passkey_rows(db, account_id)
    ]


def authentication_options(rp_id, rows, *, fallback_id):
    transports_by_name = {transport.value: transport for transport in AuthenticatorTransport}
    allowed = []
    for row in rows:
        try:
            saved_transports = json.loads(row["transports"])
        except ValueError:
            saved_transports = []
        if not isinstance(saved_transports, list):
            saved_transports = []
        transports = [
            transports_by_name[item] for item in saved_transports
            if isinstance(item, str) and item in transports_by_name
        ]
        allowed.append(PublicKeyCredentialDescriptor(
            id=base64url_to_bytes(row["credential_id"]),
            transports=transports or None,
        ))
    return generate_authentication_options(
        rp_id=rp_id,
        timeout=120000,
        allow_credentials=allowed or [PublicKeyCredentialDescriptor(id=fallback_id)],
        user_verification=UserVerificationRequirement.REQUIRED,
    )


def registration_options(db, rp_id, account):
    return generate_registration_options(
        rp_id=rp_id,
        rp_name="ZOJ",
        user_id=account["account_id"].encode(),
        user_name=account["email"],
        user_display_name=account["handle"] or account["email"],
        timeout=120000,
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.REQUIRED,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
        exclude_credentials=[
            PublicKeyCredentialDescriptor(id=base64url_to_bytes(row["credential_id"]))
            for row in passkey_rows(db, account["account_id"])
        ],
    )


def new_challenge(db, options, account_id, target, purpose, session_id, now):
    token = secrets.token_urlsafe(32)
    db.execute(
        "INSERT INTO passkey_challenges(challenge_hash,challenge,account_id,destination,purpose,session_id,expires_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (digest(token), bytes_to_base64url(options.challenge), account_id, target, purpose, session_id, now + 300),
    )
    return {"challenge_id": token, "options": json.loads(options_to_json(options))}


def take_challenge(db_path, token, purpose, now):
    with connect(db_path, write=True) as db:
        row = db.execute(
            "SELECT * FROM passkey_challenges WHERE challenge_hash = ? AND purpose = ? AND expires_at > ?",
            (digest(token), purpose, now),
        ).fetchone()
        if row:
            db.execute("DELETE FROM passkey_challenges WHERE challenge_hash = ?", (row["challenge_hash"],))
        return row


def enforce_same_origin(credential: Mapping):
    data = parse_client_data_json(base64url_to_bytes(credential["response"]["clientDataJSON"]))
    if data.cross_origin:
        raise ValueError("Cross-origin WebAuthn assertion")


def verify_assertion(credential, challenge, passkey, *, rp_id, origin):
    enforce_same_origin(credential)
    user_handle = credential["response"].get("userHandle")
    if user_handle is not None and base64url_to_bytes(user_handle) != passkey["account_id"].encode():
        raise ValueError("Invalid WebAuthn user handle")
    return verify_authentication_response(
        credential=credential,
        expected_challenge=base64url_to_bytes(challenge["challenge"]),
        expected_rp_id=rp_id,
        expected_origin=origin,
        credential_public_key=base64url_to_bytes(passkey["public_key"]),
        credential_current_sign_count=passkey["sign_count"],
        require_user_verification=True,
    )


def verify_attestation(credential, challenge, *, rp_id, origin):
    enforce_same_origin(credential)
    return verify_registration_response(
        credential=credential,
        expected_challenge=base64url_to_bytes(challenge["challenge"]),
        expected_rp_id=rp_id,
        expected_origin=origin,
        require_user_verification=True,
    )


def insert_credential(db, credential, result, account_id, name, now):
    transports = credential.get("response", {}).get("transports")
    if not isinstance(transports, list):
        transports = []
    db.execute(
        "INSERT INTO passkeys(credential_id,account_id,public_key,sign_count,name,transports,backed_up,created_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (
            bytes_to_base64url(result.credential_id), account_id,
            bytes_to_base64url(result.credential_public_key), result.sign_count,
            name, json.dumps([item for item in transports if isinstance(item, str) and len(item) < 40][:10]),
            int(result.credential_backed_up), now,
        ),
    )

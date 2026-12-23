
import secrets
import hashlib
import base64
import hmac

from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from models.oauth import (
    OAuthClient,
    OAuthAuthorizationCode,
    OAuthToken
)


# Register Claude or another OAuth client.
def register_oauth_client(db: Session, client_info: dict):
    client_id = secrets.token_urlsafe(32)

    client = OAuthClient(
        client_id=client_id,
        client_info=client_info
    )

    db.add(client)
    db.commit()
    db.refresh(client)

    return client


def get_oauth_client(db: Session, client_id: str):
    return db.query(OAuthClient).filter(
        OAuthClient.client_id == client_id
    ).first()


# Generate a short-lived, one-time authorization code.
def save_authorization_code(
    db: Session,
    client_id: str,
    user_id: int,
    redirect_uri: str,
    scopes: list,
    code_challenge: str,
    resource: str
):
    raw_code = secrets.token_urlsafe(32)

    record = OAuthAuthorizationCode(
        code_hash=hashlib.sha256(raw_code.encode()).hexdigest(),
        client_id=client_id,
        user_id=user_id,
        redirect_uri=redirect_uri,
        scopes=scopes,
        code_challenge=code_challenge,
        resource=resource,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5)
    )

    db.add(record)
    db.commit()

    return raw_code


# Verify the authorization code, redirect URI and PKCE verifier.
def verify_authorization_code(
    db: Session,
    raw_code: str,
    client_id: str,
    redirect_uri: str,
    code_verifier: str
):
    code_hash = hashlib.sha256(raw_code.encode()).hexdigest()

    record = db.query(OAuthAuthorizationCode).filter(
        OAuthAuthorizationCode.code_hash == code_hash,
        OAuthAuthorizationCode.client_id == client_id,
        OAuthAuthorizationCode.used == False
    ).with_for_update().first()

    if not record:
        return None

    if record.expires_at <= datetime.now(timezone.utc):
        return None

    if record.redirect_uri != redirect_uri:
        return None

    digest = hashlib.sha256(code_verifier.encode()).digest()
    calculated = base64.urlsafe_b64encode(digest).decode().rstrip("=")

    if not hmac.compare_digest(calculated, record.code_challenge):
        return None

    record.used = True
    db.commit()

    return record


# Create an access token and a refresh token.
# Only token hashes are stored in the database.
def create_oauth_tokens(
    db: Session,
    client_id: str,
    user_id: int,
    scopes: list,
    resource: str
):
    now = datetime.now(timezone.utc)

    access_token = secrets.token_urlsafe(32)
    refresh_token = secrets.token_urlsafe(48)

    records = [
        OAuthToken(
            token_hash=hashlib.sha256(access_token.encode()).hexdigest(),
            token_type="access",
            client_id=client_id,
            user_id=user_id,
            scopes=scopes,
            resource=resource,
            expires_at=now + timedelta(hours=1)
        ),
        OAuthToken(
            token_hash=hashlib.sha256(refresh_token.encode()).hexdigest(),
            token_type="refresh",
            client_id=client_id,
            user_id=user_id,
            scopes=scopes,
            resource=resource,
            expires_at=now + timedelta(days=30)
        )
    ]

    db.add_all(records)
    db.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": 3600
    }


# Used by the MCP server to validate access tokens.
def verify_access_token(db: Session, raw_token: str):
    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()

    record = db.query(OAuthToken).filter(
        OAuthToken.token_hash == token_hash,
        OAuthToken.token_type == "access",
        OAuthToken.revoked == False
    ).first()

    if not record or record.expires_at <= datetime.now(timezone.utc):
        return None

    return record


# Exchange a refresh token for a new pair.
def refresh_oauth_tokens(
    db: Session,
    raw_refresh_token: str,
    client_id: str
):
    token_hash = hashlib.sha256(raw_refresh_token.encode()).hexdigest()

    record = db.query(OAuthToken).filter(
        OAuthToken.token_hash == token_hash,
        OAuthToken.token_type == "refresh",
        OAuthToken.client_id == client_id,
        OAuthToken.revoked == False
    ).with_for_update().first()

    if not record:
        return None

    if record.expires_at <= datetime.now(timezone.utc):
        return None

    user_id = record.user_id
    scopes = record.scopes
    resource = record.resource

    # Consume the old refresh token.
    record.revoked = True
    db.commit()

    return create_oauth_tokens(
        db, client_id, user_id, scopes, resource
    )


# Revoke an access or refresh token.
def revoke_oauth_token(db: Session, raw_token: str):
    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()

    record = db.query(OAuthToken).filter(
        OAuthToken.token_hash == token_hash,
        OAuthToken.revoked == False
    ).first()

    if record:
        record.revoked = True
        db.commit()

    return True



""" Purpose: Claude's client details ko database mein save aur retrieve karna.
Humne oauth_service.py mein authorization code generate aur save karne ka function banaya.

PKCE (Proof Key for Code Exchange) is a security mechanism in OAuth that prevents someone else from stealing and using Claude's authorization code.

- Access token: used by Claude for MCP requests; expires in 1 hour.
- Refresh token: used to obtain a new access token; expires in 30 days.
- Only token hashes are stored in the database.

why two tokens
Because security + convenience.

Access token: Short-lived (1 hour). Used for every MCP request.

Refresh token: Long-lived (30 days). Used only to get a new access token.

Why not use one long-lived token?

If an access token gets stolen, the attacker can use it only until it expires (1 hour).

The refresh token is stored more securely and used less frequently.
 """
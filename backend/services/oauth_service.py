from sqlalchemy.orm import Session
from models.oauth import OAuthClient
import secrets
import hashlib
from datetime import datetime, timedelta, timezone
from models.oauth import OAuthAuthorizationCode
import base64
import hmac
from models.oauth import OAuthAuthorizationCode
from models.oauth import OAuthToken #Purpose: After Claude successfully exchanges the authorization code, Twiggy Genie must issue tokens.
"""
Our oauth_service.py now has the basic operations for:
- Registering and retrieving OAuth clients.
- Generating and verifying authorization codes with PKCE.
- Creating access and refresh tokens.
- Refreshing and revoking tokens.
"""
def get_oauth_client(db: Session, client_id: str):
    return (
        db.query(OAuthClient)
        .filter(OAuthClient.client_id == client_id)
        .first()
    )


def save_oauth_client(db: Session, client_id: str, client_info: dict):
    client = OAuthClient(
        client_id=client_id,
        client_info=client_info
    )

    db.add(client)
    db.commit()
    db.refresh(client)

    return client

def save_authorization_code(
    db: Session,
    client_id: str,
    user_id: int,
    redirect_uri: str,
    scopes: list,
    code_challenge: str
):
    raw_code = secrets.token_urlsafe(32)
    code_hash = hashlib.sha256(raw_code.encode()).hexdigest()

    record = OAuthAuthorizationCode(
        code_hash=code_hash,
        client_id=client_id,
        user_id=user_id,
        redirect_uri=redirect_uri,
        scopes=scopes,
        code_challenge=code_challenge,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5)
    )

    db.add(record)
    db.commit()

    return raw_code

#This prevents authorization-code reuse and verifies PKCE.
def verify_authorization_code(
    db: Session,
    raw_code: str,
    client_id: str,
    redirect_uri: str,
    code_verifier: str
):
    code_hash = hashlib.sha256(raw_code.encode()).hexdigest()

    record = (
        db.query(OAuthAuthorizationCode)
        .filter(
            OAuthAuthorizationCode.code_hash == code_hash,
            OAuthAuthorizationCode.client_id == client_id,
            OAuthAuthorizationCode.used == False
        )
        .with_for_update()
        .first()
    )

    if not record:
        return None

    if record.expires_at <= datetime.now(timezone.utc):
        return None

    if record.redirect_uri != redirect_uri:
        return None

    digest = hashlib.sha256(code_verifier.encode()).digest()
    calculated_challenge = base64.urlsafe_b64encode(digest).decode().rstrip("=")

    if not hmac.compare_digest(calculated_challenge, record.code_challenge):
        return None

    record.used = True
    db.commit()

    return record

def create_oauth_tokens(db: Session, client_id: str, user_id: int, scopes: list):
    now = datetime.now(timezone.utc)

    access_token = secrets.token_urlsafe(32)
    refresh_token = secrets.token_urlsafe(48)

    tokens = [
        OAuthToken(
            token_hash=hashlib.sha256(access_token.encode()).hexdigest(),
            token_type="access",
            client_id=client_id,
            user_id=user_id,
            scopes=scopes,
            expires_at=now + timedelta(hours=1)
        ),
        OAuthToken(
            token_hash=hashlib.sha256(refresh_token.encode()).hexdigest(),
            token_type="refresh",
            client_id=client_id,
            user_id=user_id,
            scopes=scopes,
            expires_at=now + timedelta(days=30)
        )
    ]

    db.add_all(tokens)
    db.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": 3600
    }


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

def refresh_oauth_tokens(db: Session, raw_refresh_token: str, client_id: str):
    """Old refresh token is invalidated, and a new access/refresh token pair is issued"""
    token_hash = hashlib.sha256(raw_refresh_token.encode()).hexdigest()

    record = db.query(OAuthToken).filter(
        OAuthToken.token_hash == token_hash,
        OAuthToken.token_type == "refresh",
        OAuthToken.client_id == client_id,
        OAuthToken.revoked == False
    ).with_for_update().first()

    if not record or record.expires_at <= datetime.now(timezone.utc):
        return None

    user_id = record.user_id
    scopes = record.scopes

    # Invalidate the old refresh token
    record.revoked = True
    db.commit()

    # Issue a fresh access token and refresh token
    return create_oauth_tokens(db, client_id, user_id, scopes)

def revoke_oauth_token(db: Session, raw_token: str):
    #When a user disconnects Claude, Twiggy Genie should invalidate its tokens.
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
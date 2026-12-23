
from sqlalchemy import (
    Column, Integer, String, DateTime, Boolean,
    ForeignKey, JSON
)
from datetime import datetime, timezone

from database import Base


# Stores OAuth applications such as Claude.
class OAuthClient(Base):
    __tablename__ = "oauth_clients"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(String, unique=True, nullable=False, index=True)
    client_info = Column(JSON, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )


# Stores pending authorization requests.
class OAuthAuthorizationRequest(Base):
    __tablename__ = "oauth_authorization_requests"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(String, unique=True, nullable=False, index=True)
    client_id = Column(String, nullable=False)
    request_data = Column(JSON, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)


# Stores one-time authorization codes issued after login/approval.
class OAuthAuthorizationCode(Base):
    __tablename__ = "oauth_authorization_codes"

    id = Column(Integer, primary_key=True, index=True)
    code_hash = Column(String, unique=True, nullable=False, index=True)
    client_id = Column(String, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    redirect_uri = Column(String, nullable=False)
    scopes = Column(JSON, nullable=False)
    code_challenge = Column(String, nullable=False)
    resource = Column(String, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used = Column(Boolean, default=False)


# Stores hashed access and refresh tokens.
class OAuthToken(Base):
    __tablename__ = "oauth_tokens"

    id = Column(Integer, primary_key=True, index=True)
    token_hash = Column(String, unique=True, nullable=False, index=True)
    token_type = Column(String, nullable=False)
    client_id = Column(String, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    scopes = Column(JSON, nullable=False)
    resource = Column(String, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked = Column(Boolean, default=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    

"""
1. oauth_clients: Stores registered applications (e.g. Claude) and their details.

2. oauth_authorization_requests: Stores pending authorization requests while the user logs in and grants permission.

3. oauth_authorization_codes: Stores temporary codes issued after user approval, which Claude exchanges for tokens.

4. oauth_tokens: Stores access and refresh token records, linked to users, for authentication and authorization.
"""
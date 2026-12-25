import os
import secrets
import hashlib
from datetime import datetime, timedelta, timezone

from jose import jwt, JWTError
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from models.users import User
from models.user_profiles import UserProfile
from routes.dependencies import get_db
from dotenv import load_dotenv

from models.oauth import OAuthToken
load_dotenv()

router = APIRouter()

SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = "HS256"

security = HTTPBearer()


def hash_password(password: str):
    salt = secrets.token_hex(16)

    hashed = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode(),
        salt.encode(),
        100000
    ).hex()

    return f"{salt}${hashed}"


def verify_password(password: str, stored_password: str):
    salt, hashed = stored_password.split("$")

    new_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode(),
        salt.encode(),
        100000
    ).hex()

    return new_hash == hashed


def create_access_token(user_id: int):
    payload = {
        "sub": str(user_id),
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    token = credentials.credentials
    user = None

    # 1. Try existing JWT authentication
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(payload.get("sub"))
        user = db.query(User).filter(User.id == user_id).first()
    except (JWTError, ValueError, TypeError):
        pass

    # 2. If JWT fails, try OAuth access token
    if not user:
        token_hash = hashlib.sha256(token.encode()).hexdigest()

        oauth_token = db.query(OAuthToken).filter(
            OAuthToken.token_hash == token_hash,
            OAuthToken.token_type == "access",
            OAuthToken.revoked == False,
            OAuthToken.expires_at > datetime.now(timezone.utc)
        ).first()

        if oauth_token:
            user = db.query(User).filter(
                User.id == oauth_token.user_id
            ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    return user


# Signup
@router.post("/signup")
def signup(data: dict, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data["email"]).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        name=data["name"],
        email=data["email"],
        password=hash_password(data["password"])
    )

    db.add(user)
    db.flush()

    profile = UserProfile(
        user_id=user.id,
        diet=data.get("diet", "veg"),
        allergens=data.get("allergens", []),
        city=data.get("city", "Surat"),
        budget=data.get("budget", 500),
        address=data.get("address")
    )

    db.add(profile)
    db.commit()
    db.refresh(user)

    return {
        "message": "Signup successful",
        "token": create_access_token(user.id)
    }


# Login
@router.post("/login")
def login(data: dict, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data["email"]).first()

    if not user or not verify_password(data["password"], user.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {
        "message": "Login successful",
        "token": create_access_token(user.id)
    }


# Evaluation token endpoint
@router.post("/eval/token")
def generate_eval_token(data: dict, db: Session = Depends(get_db)):
    email = f"eval_{secrets.token_hex(8)}@twiggy.local"

    user = User(
        name="Evaluation User",
        email=email,
        password=hash_password(secrets.token_urlsafe(32))
    )

    db.add(user)
    db.flush()

    profile = UserProfile(
        user_id=user.id,
        diet=data.get("diet", "veg"),
        allergens=data.get("allergens", []),
        city=data.get("city", "Surat"),
        budget=data.get("budget", 500)
    )

    db.add(profile)
    db.commit()

    return {
        "token": create_access_token(user.id)
    }

# Get currently logged-in user
@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email
    }
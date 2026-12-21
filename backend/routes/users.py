from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from models.users import User
from models.user_profiles import UserProfile
from routes.dependencies import get_db
from routes.auth import get_current_user

router = APIRouter()


# Get current user's profile
@router.get("/profile")
def get_profile(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(UserProfile).filter(
        UserProfile.user_id == user.id
    ).first()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    return {
        "name": user.name,
        "email": user.email,
        "diet": profile.diet,
        "allergens": profile.allergens,
        "city": profile.city,
        "budget": profile.budget,
        "address": profile.address
    }


# Update profile
@router.put("/profile")
def update_profile(
    data: dict,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(UserProfile).filter(
        UserProfile.user_id == user.id
    ).first()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    allowed_fields = ["diet", "allergens", "city", "budget", "address"]

    for field in allowed_fields:
        if field in data:
            setattr(profile, field, data[field])

    db.commit()
    db.refresh(profile)

    return {
        "message": "Profile updated",
        "diet": profile.diet,
        "allergens": profile.allergens,
        "city": profile.city,
        "budget": profile.budget,
        "address": profile.address
    }

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from models.users import User
from models.user_profiles import UserProfile
from routes.dependencies import get_db
from routes.auth import get_current_user

router = APIRouter()

ALLOWED_DIETS = ["veg", "nonveg", "eggetarian", "jain"]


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

    # Reject unknown fields
    invalid_fields = set(data.keys()) - set(allowed_fields)
    if invalid_fields:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid fields: {', '.join(invalid_fields)}"
        )

    # Validate diet
    if "diet" in data:
        if data["diet"] not in ALLOWED_DIETS:
            raise HTTPException(
                status_code=400,
                detail=f"Diet must be one of: {', '.join(ALLOWED_DIETS)}"
            )

    # Validate allergens
    if "allergens" in data:
        if not isinstance(data["allergens"], list):
            raise HTTPException(
                status_code=400,
                detail="Allergens must be a list"
            )

        if not all(isinstance(a, str) and a.strip() for a in data["allergens"]):
            raise HTTPException(
                status_code=400,
                detail="Each allergen must be a non-empty string"
            )

    # Validate budget
    if "budget" in data:
        if not isinstance(data["budget"], (int, float)) or isinstance(data["budget"], bool) or data["budget"] <= 0:
            raise HTTPException(
                status_code=400,
                detail="Budget must be a positive number"
            )

    # Validate city and address
    for field in ["city", "address"]:
        if field in data:
            if not isinstance(data[field], str) or not data[field].strip():
                raise HTTPException(
                    status_code=400,
                    detail=f"{field.capitalize()} must be a non-empty string"
                )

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

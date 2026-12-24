
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from models.users import User
from models.restaurants import Restaurant
from models.group_order import GroupOrder
from models.group_member import GroupMember

from routes.dependencies import get_db
from routes.auth import get_current_user

router = APIRouter()


# Create a group order
@router.post("/")
def create_group_order(
    data: dict,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = data.get("restaurant_id")
    budget_limit = data.get("budget_limit")
    expiry_hours = data.get("expiry_hours", 2)

    if not restaurant_id:
        raise HTTPException(status_code=400, detail="Restaurant ID required")

    if not isinstance(expiry_hours, int) or not 1 <= expiry_hours <= 24:
        raise HTTPException(status_code=400, detail="Expiry must be between 1 and 24 hours")

    if budget_limit is not None and (
        not isinstance(budget_limit, (int, float)) or budget_limit <= 0
    ):
        raise HTTPException(status_code=400, detail="Invalid budget limit")

    restaurant = db.query(Restaurant).filter(
        Restaurant.id == restaurant_id
    ).first()

    if not restaurant or not restaurant.is_open:
        raise HTTPException(status_code=400, detail="Restaurant not found or closed")

    invite_code = secrets.token_urlsafe(8)

    group = GroupOrder(
        host_user_id=user.id,
        restaurant_id=restaurant_id,
        invite_code=invite_code,
        budget_limit=budget_limit,
        status="OPEN",
        expires_at=datetime.now(timezone.utc) + timedelta(hours=expiry_hours)
    )

    db.add(group)
    db.flush()

    # Host automatically joins their own group
    member = GroupMember(
        group_order_id=group.id,
        user_id=user.id
    )

    db.add(member)
    db.commit()
    db.refresh(group)

    return {
        "message": "Group order created",
        "group_id": group.id,
        "invite_code": group.invite_code,
        "invite_link": f"https://twiggygenie-lyart.vercel.app/group/{group.invite_code}",
        "restaurant_id": group.restaurant_id,
        "status": group.status,
        "expires_at": group.expires_at
    }


# Join an existing group
@router.post("/join/{invite_code}")
def join_group_order(
    invite_code: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    group = db.query(GroupOrder).filter(
        GroupOrder.invite_code == invite_code
    ).first()

    if not group:
        raise HTTPException(status_code=404, detail="Group order not found")

    if group.status != "OPEN":
        raise HTTPException(status_code=400, detail="Group order is closed")

    if group.expires_at <= datetime.now(timezone.utc):
        group.status = "EXPIRED"
        db.commit()
        raise HTTPException(status_code=400, detail="Group order has expired")

    existing_member = db.query(GroupMember).filter(
        GroupMember.group_order_id == group.id,
        GroupMember.user_id == user.id
    ).first()

    if not existing_member:
        member = GroupMember(
            group_order_id=group.id,
            user_id=user.id
        )
        db.add(member)
        db.commit()

    return {
        "message": "Successfully joined group order",
        "group_id": group.id,
        "restaurant_id": group.restaurant_id,
        "status": group.status
    }

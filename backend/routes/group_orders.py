
import secrets
import json
import uuid

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func

from models.users import User
from models.user_profiles import UserProfile
from models.restaurants import Restaurant
from models.dishes import Dish
from models.group_order import GroupOrder
from models.group_member import GroupMember
from models.group_cart_item import GroupCartItem
from models.group_order_confirmation import GroupOrderConfirmation
from models.orders import Order
from models.order_items import OrderItem
from models.order_status_history import OrderStatusHistory
from models.group_message import GroupMessage
from routes.dependencies import get_db
from routes.auth import get_current_user
from services.order_simulator import simulate_order_status

router = APIRouter()


def check_group_open(group):
    if group.status != "OPEN":
        raise HTTPException(status_code=400, detail="Group order is closed")

    if group.expires_at <= datetime.now(timezone.utc):
        group.status = "EXPIRED"
        raise HTTPException(status_code=400, detail="Group order has expired")


def verify_membership(db, group_id, user_id):
    member = db.query(GroupMember).filter(
        GroupMember.group_order_id == group_id,
        GroupMember.user_id == user_id
    ).first()

    if not member:
        raise HTTPException(status_code=403, detail="Join the group first")

    return member


def reset_group_confirmations(db, group):
    members = db.query(GroupMember).filter(
        GroupMember.group_order_id == group.id
    ).all()

    for member in members:
        member.confirmed = False
        member.confirmed_at = None

    group.confirmation_requested = False

    # Invalidate previous confirmation IDs
    db.query(GroupOrderConfirmation).filter(
        GroupOrderConfirmation.group_order_id == group.id,
        GroupOrderConfirmation.used == False
    ).update(
        {"used": True},
        synchronize_session=False
    )


def validate_participant_dish(db, item, group):
    dish = db.query(Dish).filter(
        Dish.id == item.dish_id,
        Dish.restaurant_id == group.restaurant_id
    ).first()

    if not dish or not dish.available:
        raise HTTPException(status_code=400, detail="Dish unavailable")

    profile = db.query(UserProfile).filter(
        UserProfile.user_id == item.user_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=400,
            detail=f"Profile missing for participant {item.user_id}"
        )

    if profile.diet == "veg" and (not dish.is_veg or dish.contains_egg):
        raise HTTPException(
            status_code=400,
            detail="Dish violates vegetarian preference"
        )

    if profile.diet == "jain" and not dish.is_jain_friendly:
        raise HTTPException(
            status_code=400,
            detail="Dish is not Jain-friendly"
        )

    if profile.diet == "eggetarian" and not (
        dish.is_veg or dish.contains_egg
    ):
        raise HTTPException(
            status_code=400,
            detail="Dish violates eggetarian preference"
        )

    user_allergens = {
        a.lower() for a in (profile.allergens or [])
    }

    dish_allergens = {
        a.lower() for a in (dish.allergens or [])
    }

    if user_allergens.intersection(dish_allergens):
        raise HTTPException(
            status_code=400,
            detail=f"Allergen conflict for participant {item.user_id}"
        )

    return dish


# Create group order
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

    if (
        isinstance(expiry_hours, bool)
        or not isinstance(expiry_hours, int)
        or not 1 <= expiry_hours <= 24
    ):
        raise HTTPException(
            status_code=400,
            detail="Expiry must be between 1 and 24 hours"
        )

    if budget_limit is not None and (
        isinstance(budget_limit, bool)
        or not isinstance(budget_limit, (int, float))
        or budget_limit <= 0
    ):
        raise HTTPException(status_code=400, detail="Invalid budget limit")

    restaurant = db.query(Restaurant).filter(
        Restaurant.id == restaurant_id
    ).first()

    if not restaurant or not restaurant.is_open:
        raise HTTPException(
            status_code=400,
            detail="Restaurant not found or closed"
        )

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

    db.add(GroupMember(
        group_order_id=group.id,
        user_id=user.id
    ))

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


# Join group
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

    check_group_open(group)

    existing_member = db.query(GroupMember).filter(
        GroupMember.group_order_id == group.id,
        GroupMember.user_id == user.id
    ).first()

    if not existing_member:
        reset_group_confirmations(db, group)

        db.add(GroupMember(
            group_order_id=group.id,
            user_id=user.id
        ))

        db.commit()

    return {
        "message": "Successfully joined group order",
        "group_id": group.id,
        "restaurant_id": group.restaurant_id,
        "status": group.status
    }


# Add dish to group cart
@router.post("/{group_id}/items")
def add_group_cart_item(
    group_id: int,
    data: dict,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dish_id = data.get("dish_id")
    quantity = data.get("quantity", 1)

    if not dish_id:
        raise HTTPException(status_code=400, detail="Dish ID required")

    if (
        isinstance(quantity, bool)
        or not isinstance(quantity, int)
        or quantity <= 0
    ):
        raise HTTPException(status_code=400, detail="Invalid quantity")

    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).first()

    if not group:
        raise HTTPException(status_code=404, detail="Group order not found")

    check_group_open(group)
    verify_membership(db, group_id, user.id)

    dish = db.query(Dish).filter(
        Dish.id == dish_id,
        Dish.restaurant_id == group.restaurant_id
    ).first()

    if not dish or not dish.available:
        raise HTTPException(status_code=400, detail="Dish unavailable")

    restaurant = db.query(Restaurant).filter(
        Restaurant.id == group.restaurant_id
    ).first()

    if not restaurant or not restaurant.is_open:
        raise HTTPException(status_code=400, detail="Restaurant is closed")

    current_total = db.query(
        func.coalesce(
            func.sum(GroupCartItem.quantity * GroupCartItem.unit_price), 0
        )
    ).filter(
        GroupCartItem.group_order_id == group_id
    ).scalar()

    new_total = current_total + dish.price * quantity

    if group.budget_limit is not None and new_total > group.budget_limit:
        raise HTTPException(status_code=400, detail="Group budget exceeded")

    reset_group_confirmations(db, group)

    item = GroupCartItem(
        group_order_id=group_id,
        user_id=user.id,
        dish_id=dish.id,
        dish_name=dish.name,
        quantity=quantity,
        unit_price=dish.price
    )

    db.add(item)
    db.commit()
    db.refresh(item)

    return {
        "message": "Dish added to group cart",
        "item_id": item.id,
        "dish_name": item.dish_name,
        "quantity": item.quantity,
        "unit_price": item.unit_price,
        "total_price": item.quantity * item.unit_price
    }


# View group cart
@router.get("/{group_id}/cart")
def get_group_cart(
    group_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).first()

    if not group:
        raise HTTPException(status_code=404, detail="Group order not found")

    verify_membership(db, group_id, user.id)

    items = db.query(GroupCartItem, Dish, User).join(
        Dish, GroupCartItem.dish_id == Dish.id
    ).join(
        User, GroupCartItem.user_id == User.id
    ).filter(
        GroupCartItem.group_order_id == group_id
    ).all()

    cart_items = []
    grand_total = 0

    for item, dish, contributor in items:
        item_total = item.quantity * item.unit_price
        grand_total += item_total

        cart_items.append({
            "item_id": item.id,
            "dish_id": item.dish_id,
            "dish_name": item.dish_name or dish.name,
            "added_by": contributor.name,
            "added_by_user_id": item.user_id,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "total_price": item_total,
            "is_mine": item.user_id == user.id
        })

    members = db.query(GroupMember, User).join(
        User, GroupMember.user_id == User.id
    ).filter(
        GroupMember.group_order_id == group_id
    ).all()

    return {
        "group_id": group.id,
        "restaurant_id": group.restaurant_id,
        "host_user_id": group.host_user_id,
        "status": group.status,
        "confirmation_requested": group.confirmation_requested,
        "budget_limit": group.budget_limit,
        "grand_total": grand_total,
        "items": cart_items,
        "members": [
            {
                "user_id": member.user_id,
                "name": member_user.name,
                "confirmed": member.confirmed
            }
            for member, member_user in members
        ]
    }


# Update own cart item
@router.patch("/{group_id}/items/{item_id}")
def update_group_cart_item(
    group_id: int,
    item_id: int,
    data: dict,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    quantity = data.get("quantity")

    if (
        isinstance(quantity, bool)
        or not isinstance(quantity, int)
        or quantity <= 0
    ):
        raise HTTPException(status_code=400, detail="Invalid quantity")

    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).first()

    if not group:
        raise HTTPException(status_code=404, detail="Group order not found")

    check_group_open(group)
    verify_membership(db, group_id, user.id)

    item = db.query(GroupCartItem).filter(
        GroupCartItem.id == item_id,
        GroupCartItem.group_order_id == group_id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if item.user_id != user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only update your own items"
        )

    current_total = db.query(
        func.coalesce(
            func.sum(GroupCartItem.quantity * GroupCartItem.unit_price), 0
        )
    ).filter(
        GroupCartItem.group_order_id == group_id
    ).scalar()

    new_total = (
        current_total
        - item.quantity * item.unit_price
        + quantity * item.unit_price
    )

    if group.budget_limit is not None and new_total > group.budget_limit:
        raise HTTPException(status_code=400, detail="Group budget exceeded")

    reset_group_confirmations(db, group)

    item.quantity = quantity
    db.commit()

    return {
        "message": "Group cart item updated",
        "item_id": item.id,
        "quantity": item.quantity,
        "total_price": item.quantity * item.unit_price
    }


# Delete own item (host can delete anyone's item)
@router.delete("/{group_id}/items/{item_id}")
def delete_group_cart_item(
    group_id: int,
    item_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).first()

    if not group:
        raise HTTPException(status_code=404, detail="Group order not found")

    check_group_open(group)
    verify_membership(db, group_id, user.id)

    item = db.query(GroupCartItem).filter(
        GroupCartItem.id == item_id,
        GroupCartItem.group_order_id == group_id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if item.user_id != user.id and group.host_user_id != user.id:
        raise HTTPException(
            status_code=403,
            detail="Not authorized to delete this item"
        )

    reset_group_confirmations(db, group)

    db.delete(item)
    db.commit()

    return {"message": "Group cart item deleted"}


# Host requests final confirmation from all members
@router.post("/{group_id}/preview")
def preview_group_order(
    group_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).first()

    if not group:
        raise HTTPException(status_code=404, detail="Group order not found")

    check_group_open(group)

    if group.host_user_id != user.id:
        raise HTTPException(status_code=403, detail="Only host can request confirmation")

    items = db.query(GroupCartItem).filter(
        GroupCartItem.group_order_id == group_id
    ).all()

    if not items:
        raise HTTPException(status_code=400, detail="Group cart is empty")

    host_profile = db.query(UserProfile).filter(
        UserProfile.user_id == user.id
    ).first()

    if not host_profile or not host_profile.address:
        raise HTTPException(
            status_code=400,
            detail="Please add a delivery address to your profile"
        )

    restaurant = db.query(Restaurant).filter(
        Restaurant.id == group.restaurant_id
    ).first()

    if not restaurant or not restaurant.is_open:
        raise HTTPException(status_code=400, detail="Restaurant is closed")

    reset_group_confirmations(db, group)

    total = 0
    snapshot = []

    for item in items:
        dish = validate_participant_dish(db, item, group)

        item_total = item.quantity * item.unit_price
        total += item_total

        # Store dish name and price snapshot
        item.dish_name = item.dish_name or dish.name

        snapshot.append({
            "dish_id": item.dish_id,
            "dish_name": item.dish_name,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "added_by": item.user_id
        })

    if group.budget_limit is not None and total > group.budget_limit:
        raise HTTPException(status_code=400, detail="Group budget exceeded")

    requires_confirmation = (
        host_profile.budget is not None
        and total > host_profile.budget
    ) or total > 2000

    confirmation_id = str(uuid.uuid4())

    confirmation = GroupOrderConfirmation(
        confirmation_id=confirmation_id,
        group_order_id=group.id,
        user_id=user.id,
        cart_snapshot=json.dumps(snapshot),
        total_amount=total,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=10),
        used=False
    )

    group.confirmation_requested = True

    db.add(confirmation)
    db.commit()

    return {
        "message": "Confirmation requested from all group members",
        "confirmation_id": confirmation_id,
        "items": snapshot,
        "total": total,
        "delivery_address": host_profile.address,
        "requires_confirmation": requires_confirmation,
        "confirmation_message": (
            "Group order exceeds your saved budget or ₹2000. "
            "Additional host confirmation will be required."
            if requires_confirmation else None
        ),
        "members_required": db.query(GroupMember).filter(
            GroupMember.group_order_id == group_id
        ).count(),
        "expires_in_minutes": 10
    }


# Individual member confirms the final group cart
@router.post("/{group_id}/confirm")
def confirm_group_order(
    group_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).first()

    if not group:
        raise HTTPException(status_code=404, detail="Group order not found")

    check_group_open(group)

    member = verify_membership(db, group_id, user.id)

    if not group.confirmation_requested:
        raise HTTPException(
            status_code=400,
            detail="Host has not requested final confirmation yet"
        )

    member.confirmed = True
    member.confirmed_at = datetime.now(timezone.utc)

    db.commit()

    members = db.query(GroupMember).filter(
        GroupMember.group_order_id == group_id
    ).all()

    confirmed_count = sum(1 for m in members if m.confirmed)
    all_confirmed = len(members) > 0 and confirmed_count == len(members)

    return {
        "message": "Your confirmation has been recorded",
        "confirmed": True,
        "confirmed_members": confirmed_count,
        "total_members": len(members),
        "all_confirmed": all_confirmed
    }


# Host places the combined order after everyone confirms
@router.post("/{group_id}/place")
def place_group_order(
    group_id: int,
    data: dict,
    background_tasks: BackgroundTasks,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).with_for_update().first()

    if not group:
        raise HTTPException(status_code=404, detail="Group order not found")

    if group.host_user_id != user.id:
        raise HTTPException(
            status_code=403,
            detail="Only the host can place and pay for the group order"
        )

    if group.status != "OPEN":
        raise HTTPException(status_code=400, detail="Group order is not open")

    if group.expires_at <= datetime.now(timezone.utc):
        group.status = "EXPIRED"
        db.commit()
        raise HTTPException(status_code=400, detail="Group order expired")

    if not group.confirmation_requested:
        raise HTTPException(
            status_code=400,
            detail="Host must request confirmation first"
        )

    members = db.query(GroupMember).filter(
        GroupMember.group_order_id == group_id
    ).with_for_update().all()

    if not members or not all(member.confirmed for member in members):
        pending = [
            member.user_id for member in members if not member.confirmed
        ]

        raise HTTPException(
            status_code=400,
            detail={
                "message": "Every group member must confirm before checkout",
                "pending_user_ids": pending,
                "confirmed_members": sum(1 for m in members if m.confirmed),
                "total_members": len(members)
            }
        )

    confirmation = db.query(GroupOrderConfirmation).filter(
        GroupOrderConfirmation.confirmation_id == data.get("confirmation_id"),
        GroupOrderConfirmation.group_order_id == group_id,
        GroupOrderConfirmation.user_id == user.id,
        GroupOrderConfirmation.used == False
    ).with_for_update().first()

    if not confirmation:
        raise HTTPException(
            status_code=400,
            detail="Invalid or used confirmation ID"
        )

    if confirmation.expires_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Confirmation ID expired")

    profile = db.query(UserProfile).filter(
        UserProfile.user_id == user.id
    ).first()

    if not profile or not profile.address:
        raise HTTPException(
            status_code=400,
            detail="Host delivery address missing"
        )

    current_items = db.query(GroupCartItem).filter(
        GroupCartItem.group_order_id == group_id
    ).all()

    if not current_items:
        raise HTTPException(status_code=400, detail="Group cart is empty")

    snapshot = json.loads(confirmation.cart_snapshot)

    current_snapshot = sorted([
        (item.dish_id, item.quantity, item.unit_price, item.user_id)
        for item in current_items
    ])

    confirmed_snapshot = sorted([
        (
            item["dish_id"],
            item["quantity"],
            item["unit_price"],
            item["added_by"]
        )
        for item in snapshot
    ])

    if current_snapshot != confirmed_snapshot:
        raise HTTPException(
            status_code=400,
            detail="Group cart changed. Request confirmation again."
        )

    restaurant = db.query(Restaurant).filter(
        Restaurant.id == group.restaurant_id
    ).first()

    if not restaurant or not restaurant.is_open:
        raise HTTPException(status_code=400, detail="Restaurant is closed")

    total = 0

    for item in current_items:
        validate_participant_dish(db, item, group)
        total += item.quantity * item.unit_price

    if group.budget_limit is not None and total > group.budget_limit:
        raise HTTPException(status_code=400, detail="Group budget exceeded")

    if total != confirmation.total_amount:
        raise HTTPException(
            status_code=400,
            detail="Order total changed. Request confirmation again."
        )

    requires_confirmation = (
        profile.budget is not None and total > profile.budget
    ) or total > 2000

    if requires_confirmation and data.get("additional_confirmation") is not True:
        raise HTTPException(
            status_code=400,
            detail="Additional host confirmation required"
        )

    order = Order(
        user_id=user.id,
        status="PLACED",
        total_amount=total,
        delivery_address=profile.address
    )

    db.add(order)
    db.flush()

    for item in snapshot:
        db.add(OrderItem(
            order_id=order.id,
            dish_id=item["dish_id"],
            dish_name=item["dish_name"],
            quantity=item["quantity"],
            unit_price=item["unit_price"]
        ))

    db.add(OrderStatusHistory(
        order_id=order.id,
        status="PLACED"
    ))

    confirmation.used = True
    group.status = "COMPLETED"
    group.final_order_id = order.id

    db.commit()
    db.refresh(order)

    background_tasks.add_task(
        simulate_order_status,
        order.id
    )

    return {
        "message": "Group order placed successfully",
        "order_id": order.id,
        "group_id": group.id,
        "status": order.status,
        "total": order.total_amount,
        "paid_by": user.id
    }


# Past group orders for every participant
@router.get("/history")
def get_group_order_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    memberships = db.query(GroupMember).filter(
        GroupMember.user_id == user.id
    ).all()

    group_ids = [member.group_order_id for member in memberships]

    if not group_ids:
        return {"group_orders": []}

    groups = db.query(GroupOrder).filter(
        GroupOrder.id.in_(group_ids),
        GroupOrder.status == "COMPLETED"
    ).order_by(
        GroupOrder.created_at.desc()
    ).all()

    history = []

    for group in groups:
        order = db.query(Order).filter(
            Order.id == group.final_order_id
        ).first()

        restaurant = db.query(Restaurant).filter(
            Restaurant.id == group.restaurant_id
        ).first()

        items = db.query(GroupCartItem, User).join(
            User, GroupCartItem.user_id == User.id
        ).filter(
            GroupCartItem.group_order_id == group.id
        ).all()

        group_items = []
        my_items = []
        my_contribution = 0

        for item, contributor in items:
            entry = {
                "dish_id": item.dish_id,
                "dish_name": item.dish_name or "Dish",
                "added_by": contributor.name,
                "added_by_user_id": item.user_id,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "total_price": item.quantity * item.unit_price
            }

            group_items.append(entry)

            if item.user_id == user.id:
                my_items.append(entry)
                my_contribution += entry["total_price"]

        host = db.query(User).filter(
            User.id == group.host_user_id
        ).first()

        history.append({
            "group_id": group.id,
            "order_id": order.id if order else None,
            "restaurant_name": restaurant.name if restaurant else None,
            "host_name": host.name if host else None,
            "host_user_id": group.host_user_id,
            "paid_by_user_id": group.host_user_id,
            "total_amount": order.total_amount if order else None,
            "order_status": order.status if order else None,
            "created_at": order.created_at if order else group.created_at,
            "my_contribution": my_contribution,
            "my_items": my_items,
            "all_items": group_items
        })

    return {"group_orders": history}



# Send a group chat message
@router.post("/{group_id}/messages")
def send_group_message(
    group_id: int,
    data: dict,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).first()

    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    verify_membership(db, group_id, user.id)

    message = data.get("message")

    if not isinstance(message, str) or not message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    if len(message.strip()) > 2000:
        raise HTTPException(
            status_code=400,
            detail="Message cannot exceed 2000 characters"
        )

    new_message = GroupMessage(
        group_order_id=group_id,
        user_id=user.id,
        message=message.strip()
    )

    db.add(new_message)
    db.commit()
    db.refresh(new_message)

    return {
        "message": "Message sent",
        "data": {
            "id": new_message.id,
            "user_id": user.id,
            "sender_name": user.name,
            "message": new_message.message,
            "created_at": new_message.created_at,
            "is_mine": True
        }
    }


# Get persistent group chat messages
@router.get("/{group_id}/messages")
def get_group_messages(
    group_id: int,
    limit: int = 100,
    before_id: int = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).first()

    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    verify_membership(db, group_id, user.id)

    limit = max(1, min(limit, 100))

    query = db.query(GroupMessage, User).join(
        User, GroupMessage.user_id == User.id
    ).filter(
        GroupMessage.group_order_id == group_id
    )

    if before_id is not None:
        query = query.filter(GroupMessage.id < before_id)

    messages = query.order_by(
        GroupMessage.id.desc()
    ).limit(limit).all()

    messages.reverse()

    return {
        "group_id": group_id,
        "messages": [
            {
                "id": message.id,
                "user_id": message.user_id,
                "sender_name": sender.name,
                "message": message.message,
                "created_at": message.created_at,
                "is_mine": message.user_id == user.id
            }
            for message, sender in messages
        ]
    }

# Get all groups created or joined by the current user
@router.get("/mine")
def get_my_groups(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    groups = db.query(GroupOrder).outerjoin(
        GroupMember,
        GroupMember.group_order_id == GroupOrder.id
    ).filter(
        (GroupOrder.host_user_id == user.id) |
        (GroupMember.user_id == user.id)
    ).distinct().order_by(
        GroupOrder.created_at.desc()
    ).all()

    result = []

    for group in groups:
        restaurant = db.query(Restaurant).filter(
            Restaurant.id == group.restaurant_id
        ).first()

        host = db.query(User).filter(
            User.id == group.host_user_id
        ).first()

        members = db.query(GroupMember, User).join(
            User,
            GroupMember.user_id == User.id
        ).filter(
            GroupMember.group_order_id == group.id
        ).all()

        items = db.query(GroupCartItem).filter(
            GroupCartItem.group_order_id == group.id
        ).all()

        order = None
        if group.final_order_id:
            order = db.query(Order).filter(
                Order.id == group.final_order_id
            ).first()

        result.append({
            "id": group.id,
            "invite_code": group.invite_code,
            "status": group.status,
            "restaurant_id": group.restaurant_id,
            "restaurant_name": restaurant.name if restaurant else None,
            "host_user_id": group.host_user_id,
            "host_name": host.name if host else None,
            "is_host": group.host_user_id == user.id,
            "budget_limit": group.budget_limit,
            "expires_at": group.expires_at,
            "created_at": group.created_at,
            "final_order_id": group.final_order_id,
            "total_amount": (
                order.total_amount if order else
                sum(item.unit_price * item.quantity for item in items)
            ),
            "members": [
                {
                    "user_id": member.user_id,
                    "name": member_user.name,
                    "confirmed": member.confirmed
                }
                for member, member_user in members
            ],
            "item_count": len(items)
        })

    return {"groups": result}

# Get details of one group order
@router.get("/{group_id}")
def get_group_order_details(
    group_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    group = db.query(GroupOrder).filter(
        GroupOrder.id == group_id
    ).first()

    if not group:
        raise HTTPException(
            status_code=404,
            detail="Group order not found"
        )

    verify_membership(db, group_id, user.id)

    restaurant = db.query(Restaurant).filter(
        Restaurant.id == group.restaurant_id
    ).first()

    host = db.query(User).filter(
        User.id == group.host_user_id
    ).first()

    return {
        "id": group.id,
        "group_id": group.id,
        "restaurant_id": group.restaurant_id,
        "restaurant_name": restaurant.name if restaurant else None,
        "host_user_id": group.host_user_id,
        "host_name": host.name if host else None,
        "is_host": group.host_user_id == user.id,
        "invite_code": group.invite_code,
        "status": group.status,
        "budget_limit": group.budget_limit,
        "expires_at": group.expires_at,
        "confirmation_requested": group.confirmation_requested,
        "final_order_id": group.final_order_id
    }
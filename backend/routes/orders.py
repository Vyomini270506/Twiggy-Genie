
import json
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from models.users import User
from models.user_profiles import UserProfile
from models.restaurants import Restaurant
from models.dishes import Dish
from models.carts import Cart
from models.cart_items import CartItem
from models.orders import Order
from models.order_items import OrderItem
from models.order_confirmations import OrderConfirmation
from models.order_status_history import OrderStatusHistory

from routes.dependencies import get_db
from routes.auth import get_current_user
from services.order_simulator import simulate_order_status


router = APIRouter()


@router.get("/")
def get_order_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    orders = (
        db.query(Order)
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )

    result = []

    for order in orders:
        items = db.query(OrderItem).filter(
            OrderItem.order_id == order.id
        ).all()

        result.append({
            "order_id": order.id,
            "status": order.status,
            "total": order.total_amount,
            "delivery_address": order.delivery_address,
            "created_at": order.created_at,
            "items": [
                {
                    "dish_name": item.dish_name,
                    "quantity": item.quantity,
                    "unit_price": item.unit_price
                }
                for item in items
            ]
        })

    return result

# --------------------------------------------------
# 1. PREVIEW ORDER
# --------------------------------------------------
# Shows the cart total and generates a confirmation ID.
# The confirmation ID is valid for 10 minutes.
# If the order exceeds the saved budget or ₹2000,
# the user must give additional confirmation.

@router.post("/preview")
def preview_order(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Get the user's active cart
    cart = db.query(Cart).filter(
        Cart.user_id == user.id,
        Cart.status == "ACTIVE"
    ).first()

    if not cart:
        raise HTTPException(status_code=400, detail="No active cart found")

    # Get all items in the cart
    cart_items = db.query(CartItem).filter(
        CartItem.cart_id == cart.id
    ).all()

    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    # Get user profile
    profile = db.query(UserProfile).filter(
        UserProfile.user_id == user.id
    ).first()

    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")

    if not profile.address:
        raise HTTPException(status_code=400, detail="Please add a delivery address")

    total = 0
    snapshot = []

    # Validate every dish before generating the preview
    for item in cart_items:

        dish = db.query(Dish).filter(
            Dish.id == item.dish_id
        ).first()

        if not dish or not dish.available:
            raise HTTPException(status_code=400, detail="Dish is unavailable")

        restaurant = db.query(Restaurant).filter(
            Restaurant.id == dish.restaurant_id
        ).first()

        if not restaurant or not restaurant.is_open:
            raise HTTPException(status_code=400, detail="Restaurant is closed")

        # Check dietary restrictions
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

        if profile.diet == "eggetarian" and not (dish.is_veg or dish.contains_egg):
            raise HTTPException(
                status_code=400,
                detail="Dish violates eggetarian preference"
            )

        # Check allergens
        user_allergens = {
            a.lower() for a in (profile.allergens or [])
        }

        dish_allergens = {
            a.lower() for a in (dish.allergens or [])
        }

        if user_allergens.intersection(dish_allergens):
            raise HTTPException(
                status_code=400,
                detail="Dish contains an allergen in your profile"
            )

        # Calculate item total
        item_total = item.unit_price * item.quantity
        total += item_total

        # Store a snapshot so later menu/cart changes
        # do not modify the order being confirmed.
        snapshot.append({
            "dish_id": dish.id,
            "dish_name": dish.name,
            "quantity": item.quantity,
            "unit_price": item.unit_price
        })

    # Check whether additional user confirmation is required
    requires_confirmation = (
        total > profile.budget or total > 2000
    )

    # Generate a unique confirmation ID
    confirmation_id = str(uuid.uuid4())

    # Confirmation expires after 10 minutes
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)

    confirmation = OrderConfirmation(
        confirmation_id=confirmation_id,
        user_id=user.id,
        cart_id=cart.id,
        cart_snapshot=json.dumps(snapshot),
        total_amount=total,
        expires_at=expires_at,
        used=False
    )

    db.add(confirmation)
    db.commit()

    return {
        "message": "Order preview generated successfully",
        "confirmation_id": confirmation_id,
        "items": snapshot,
        "total": total,
        "delivery_address": profile.address,
        "requires_confirmation": requires_confirmation,
        "confirmation_message": (
            "Your order exceeds the saved budget or ₹2000 threshold. "
            "Do you want to proceed?"
            if requires_confirmation
            else None
        ),
        "expires_in_minutes": 10
    }


# --------------------------------------------------
# 2. PLACE ORDER
# --------------------------------------------------
# Requires a valid confirmation ID from preview_order.
# If the order exceeds the saved budget or ₹2000,
# additional_confirmation must explicitly be True.

@router.post("/place")
def place_order(
    data: dict,
    background_tasks: BackgroundTasks,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Find an unused confirmation belonging to this user
    confirmation = db.query(OrderConfirmation).filter(
        OrderConfirmation.confirmation_id == data.get("confirmation_id"),
        OrderConfirmation.user_id == user.id,
        OrderConfirmation.used == False
    ).with_for_update().first()

    if not confirmation:
        raise HTTPException(
            status_code=400,
            detail="Invalid or already used confirmation ID"
        )

    # Check whether confirmation has expired
    if confirmation.expires_at <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Confirmation ID has expired"
        )

    # Check whether the original cart is still active
    cart = db.query(Cart).filter(
        Cart.id == confirmation.cart_id,
        Cart.user_id == user.id,
        Cart.status == "ACTIVE"
    ).first()

    if not cart:
        raise HTTPException(
            status_code=400,
            detail="Cart is no longer active"
        )

    # Get user profile
    profile = db.query(UserProfile).filter(
        UserProfile.user_id == user.id
    ).first()

    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")

    # Additional confirmation for budget/₹2000 threshold
    requires_confirmation = (
        confirmation.total_amount > profile.budget
        or confirmation.total_amount > 2000
    )

    # Only an explicit True allows the order to proceed
    if requires_confirmation and data.get("additional_confirmation") is not True:
        raise HTTPException(
            status_code=400,
            detail=(
                "Order exceeds the saved budget or ₹2000 threshold. "
                "Explicit confirmation is required."
            )
        )

    # Create the order
    order = Order(
        user_id=user.id,
        status="PLACED",
        total_amount=confirmation.total_amount,
        delivery_address=profile.address
    )

    db.add(order)
    db.flush()

    # Retrieve the saved cart snapshot
    snapshot = json.loads(confirmation.cart_snapshot)

    # Create individual order items
    for item in snapshot:
        order_item = OrderItem(
            order_id=order.id,
            dish_id=item["dish_id"],
            dish_name=item["dish_name"],
            quantity=item["quantity"],
            unit_price=item["unit_price"]
        )

        db.add(order_item)

    # Record the initial order status
    db.add(OrderStatusHistory(
        order_id=order.id,
        status="PLACED"
    ))

    # Mark confirmation as used and cart as checked out
    confirmation.used = True
    cart.status = "CHECKED_OUT"

    db.commit()
    db.refresh(order)

    # Start automatic order status updates in the background
    background_tasks.add_task(
        simulate_order_status,
        order.id
    )

    return {
        "message": "Order placed successfully",
        "order_id": order.id,
        "status": order.status,
        "total": order.total_amount
    }


# --------------------------------------------------
# 3. TRACK ORDER
# --------------------------------------------------
# Returns order details and its status history.

@router.get("/{order_id}")
def track_order(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Only allow users to access their own orders
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user.id
    ).first()

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Fetch order items
    items = db.query(OrderItem).filter(
        OrderItem.order_id == order.id
    ).all()

    # Fetch status history
    history = db.query(OrderStatusHistory).filter(
        OrderStatusHistory.order_id == order.id
    ).order_by(OrderStatusHistory.changed_at).all()

    return {
        "order_id": order.id,
        "status": order.status,
        "total": order.total_amount,
        "delivery_address": order.delivery_address,
        "items": [
            {
                "dish_id": item.dish_id,
                "dish_name": item.dish_name,
                "quantity": item.quantity,
                "unit_price": item.unit_price
            }
            for item in items
        ],
        "status_history": [
            {
                "status": entry.status,
                "changed_at": entry.changed_at
            }
            for entry in history
        ]
    }


# --------------------------------------------------
# 4. CANCEL ORDER
# --------------------------------------------------
# Orders can only be cancelled while PLACED or ACCEPTED.

@router.post("/{order_id}/cancel")
def cancel_order(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Find the user's order
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user.id
    ).with_for_update().first()

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Cancellation is allowed only during early stages
    if order.status not in ["PLACED", "ACCEPTED"]:
        raise HTTPException(
            status_code=400,
            detail="Order cannot be cancelled at this stage"
        )

    # Update order status
    order.status = "CANCELLED"

    # Record cancellation in status history
    db.add(OrderStatusHistory(
        order_id=order.id,
        status="CANCELLED"
    ))

    db.commit()

    return {
        "message": "Order cancelled successfully",
        "order_id": order.id,
        "status": order.status
    }

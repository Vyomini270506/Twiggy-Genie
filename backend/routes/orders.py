import json
import uuid

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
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
from fastapi import BackgroundTasks
from services.order_simulator import simulate_order_status

from routes.dependencies import get_db
from routes.auth import get_current_user

router = APIRouter()


# Preview order and generate confirmation ID
@router.post("/preview")
def preview_order(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cart = db.query(Cart).filter(
        Cart.user_id == user.id,
        Cart.status == "ACTIVE"
    ).first()

    if not cart:
        raise HTTPException(status_code=404, detail="Active cart not found")

    items = db.query(CartItem).filter(
        CartItem.cart_id == cart.id
    ).all()

    if not items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    profile = db.query(UserProfile).filter(
        UserProfile.user_id == user.id
    ).first()

    if not profile or not profile.address:
        raise HTTPException(status_code=400, detail="Please add a delivery address")

    snapshot = []
    total = 0

    for item in items:
        dish = db.query(Dish).filter(Dish.id == item.dish_id).first()

        if not dish or not dish.available:
            raise HTTPException(status_code=400, detail="A dish in your cart is unavailable")

        restaurant = db.query(Restaurant).filter(
            Restaurant.id == dish.restaurant_id
        ).first()

        if not restaurant or not restaurant.is_open:
            raise HTTPException(status_code=400, detail="A restaurant in your cart is closed")

        subtotal = item.quantity * item.unit_price
        total += subtotal

        snapshot.append({
            "dish_id": dish.id,
            "dish_name": dish.name,
            "quantity": item.quantity,
            "unit_price": item.unit_price
        })

    if total > profile.budget:
        raise HTTPException(status_code=400, detail="Order exceeds your saved budget")

    if total > 2000:
        raise HTTPException(status_code=400, detail="Order exceeds ₹2000. Please review and confirm separately.")

    confirmation_id = str(uuid.uuid4())

    confirmation = OrderConfirmation(
        confirmation_id=confirmation_id,
        user_id=user.id,
        cart_id=cart.id,
        cart_snapshot=json.dumps(snapshot),
        total_amount=total,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=10),
        used=False
    )

    db.add(confirmation)
    db.commit()

    return {
        "message": "Please review your order before placing it",
        "confirmation_id": confirmation_id,
        "items": snapshot,
        "total": round(total, 2),
        "delivery_address": profile.address,
        "expires_in_minutes": 10
    }


# Place order
@router.post("/place")
def place_order(
    data: dict,
    background_tasks: BackgroundTasks,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    confirmation = db.query(OrderConfirmation).filter(
        OrderConfirmation.confirmation_id == data.get("confirmation_id"),
        OrderConfirmation.user_id == user.id,
        OrderConfirmation.used == False
    ).with_for_update().first()

    if not confirmation:
        raise HTTPException(status_code=400, detail="Invalid or already used confirmation ID")

    if confirmation.expires_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Confirmation ID has expired")

    cart = db.query(Cart).filter(
        Cart.id == confirmation.cart_id,
        Cart.user_id == user.id,
        Cart.status == "ACTIVE"
    ).first()

    if not cart:
        raise HTTPException(status_code=400, detail="Cart is no longer active")

    profile = db.query(UserProfile).filter(
        UserProfile.user_id == user.id
    ).first()

    order = Order(
        user_id=user.id,
        status="PLACED",
        total_amount=confirmation.total_amount,
        delivery_address=profile.address
    )

    db.add(order)
    db.flush()

    snapshot = json.loads(confirmation.cart_snapshot)

    for item in snapshot:
        order_item = OrderItem(
            order_id=order.id,
            dish_id=item["dish_id"],
            dish_name=item["dish_name"],
            quantity=item["quantity"],
            unit_price=item["unit_price"]
        )
        db.add(order_item)

    db.add(OrderStatusHistory(
        order_id=order.id,
        status="PLACED"
    ))

    confirmation.used = True
    cart.status = "CHECKED_OUT"

    db.commit()
    db.refresh(order)
    background_tasks.add_task(simulate_order_status, order.id)
    #The order will be placed first, and FastAPI will run the simulator in the background after returning the response.
    return {
        "message": "Order placed successfully",
        "order_id": order.id,
        "status": order.status,
        "total": order.total_amount
    }


# Track order
@router.get("/{order_id}")
def track_order(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user.id
    ).first()

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    history = db.query(OrderStatusHistory).filter(
        OrderStatusHistory.order_id == order.id
    ).order_by(OrderStatusHistory.changed_at).all()

    return {
        "order_id": order.id,
        "status": order.status,
        "total": order.total_amount,
        "delivery_address": order.delivery_address,
        "status_history": [
            {"status": h.status, "changed_at": h.changed_at}
            for h in history
        ]
    }


# Cancel order
@router.post("/{order_id}/cancel")
def cancel_order(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user.id
    ).first()

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if order.status not in ["PLACED", "ACCEPTED"]:
        raise HTTPException(status_code=400, detail="This order can no longer be cancelled")

    order.status = "CANCELLED"

    db.add(OrderStatusHistory(
        order_id=order.id,
        status="CANCELLED"
    ))

    db.commit()

    return {
        "message": "Order cancelled",
        "order_id": order.id,
        "status": order.status
    }
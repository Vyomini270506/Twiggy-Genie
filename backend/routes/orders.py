
import json
import uuid
from datetime import datetime, timedelta, timezone
import os
import logging
import razorpay
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from models.group_order import GroupOrder
from models.group_member import GroupMember
from models.group_cart_item import GroupCartItem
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

razorpay_client = razorpay.Client(
    auth=(
        os.getenv("RAZORPAY_KEY_ID"),
        os.getenv("RAZORPAY_KEY_SECRET")
    )
)


@router.get("/")
def get_order_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    result = []

    # Find all completed group orders this user participated in
    group_ids = [
        row[0] for row in db.query(GroupMember.group_order_id)
        .filter(GroupMember.user_id == user.id)
        .all()
    ]

    groups = []
    if group_ids:
        groups = db.query(GroupOrder).filter(
            GroupOrder.id.in_(group_ids),
            GroupOrder.status == "COMPLETED"
        ).all()

    # Exclude group orders from individual history to avoid duplicates
    group_order_ids = [
        group.final_order_id
        for group in groups
        if group.final_order_id is not None
    ]

    orders_query = db.query(Order).filter(Order.user_id == user.id)

    if group_order_ids:
        orders_query = orders_query.filter(
            ~Order.id.in_(group_order_ids)
        )

    # Normal individual orders
    orders = orders_query.all()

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
            "is_group_order": False,
            "items": [
                {
                    "dish_name": item.dish_name,
                    "quantity": item.quantity,
                    "unit_price": item.unit_price
                }
                for item in items
            ]
        })

    # Group orders: visible to every participant
    for group in groups:
        order = db.query(Order).filter(
            Order.id == group.final_order_id
        ).first()

        if not order:
            continue

        items = db.query(GroupCartItem, User).join(
            User, GroupCartItem.user_id == User.id
        ).filter(
            GroupCartItem.group_order_id == group.id
        ).all()

        all_items = []
        my_items = []
        my_contribution = 0

        for item, contributor in items:
            item_total = item.quantity * item.unit_price

            entry = {
                "dish_name": item.dish_name,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "total_price": item_total,
                "added_by": contributor.name,
                "added_by_user_id": item.user_id
            }

            all_items.append(entry)

            if item.user_id == user.id:
                my_items.append(entry)
                my_contribution += item_total

        result.append({
            "order_id": order.id,
            "group_id": group.id,
            "status": order.status,
            "total": order.total_amount,
            "delivery_address": order.delivery_address,
            "created_at": order.created_at,
            "is_group_order": True,
            "paid_by_user_id": group.host_user_id,
            "my_contribution": my_contribution,
            "my_items": my_items,
            "items": all_items
        })

    result.sort(
        key=lambda x: x["created_at"].timestamp(),
        reverse=True
    )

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

    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")

    total = confirmation.total_amount
    payment_method = data.get("payment_method")

    if payment_method not in ["COD", "RAZORPAY"]:
        raise HTTPException(status_code=400, detail="Invalid payment method")

    # COD is allowed only below ₹2000
    if payment_method == "COD":
        if total >= 2000:
            raise HTTPException(
                status_code=400,
                detail="COD is available only for orders below ₹2000"
            )

        confirmation.payment_method = "COD"
        confirmation.payment_status = "COD_PENDING"

    # Razorpay requires successful payment verification
    elif payment_method == "RAZORPAY":
        if confirmation.payment_status != "PAID":
            raise HTTPException(
                status_code=400,
                detail="Please complete and verify your Razorpay payment first"
            )

        confirmation.payment_method = "RAZORPAY"

    # Preserve existing additional confirmation requirement
    requires_confirmation = (
        total > profile.budget or total > 2000
    )

    if requires_confirmation and data.get("additional_confirmation") is not True:
        raise HTTPException(
            status_code=400,
            detail="Additional confirmation is required"
        )

    order = Order(
        user_id=user.id,
        status="PLACED",
        total_amount=total,
        delivery_address=profile.address,
        payment_method=payment_method,
        payment_status=confirmation.payment_status,
        razorpay_order_id=confirmation.razorpay_order_id,
        razorpay_payment_id=confirmation.razorpay_payment_id
    )

    db.add(order)
    db.flush()

    snapshot = json.loads(confirmation.cart_snapshot)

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
    cart.status = "CHECKED_OUT"

    db.commit()
    db.refresh(order)

    background_tasks.add_task(
        simulate_order_status,
        order.id
    )

    return {
        "message": "Order placed successfully",
        "order_id": order.id,
        "status": order.status,
        "total": order.total_amount,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status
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

@router.post("/verify-payment")
def verify_payment(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    confirmation = db.query(OrderConfirmation).filter(
        OrderConfirmation.confirmation_id == data.get("confirmation_id"),
        OrderConfirmation.user_id == current_user.id,
        OrderConfirmation.used == False
    ).first()

    if not confirmation or not confirmation.razorpay_order_id:
        raise HTTPException(status_code=404, detail="Payment order not found")

    if confirmation.expires_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Confirmation expired")

    if confirmation.payment_status == "PAID":
        raise HTTPException(status_code=400, detail="Payment already verified")

    if data.get("razorpay_order_id") != confirmation.razorpay_order_id:
        raise HTTPException(status_code=400, detail="Invalid payment order")

    try:
        razorpay_client.utility.verify_payment_signature({
            "razorpay_order_id": data.get("razorpay_order_id"),
            "razorpay_payment_id": data.get("razorpay_payment_id"),
            "razorpay_signature": data.get("razorpay_signature")
        })

        confirmation.payment_status = "PAID"
        confirmation.razorpay_payment_id = data.get("razorpay_payment_id")
        db.commit()

        return {"message": "Payment verified successfully"}

    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Payment verification failed")

@router.post("/create-payment")
def create_payment(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    confirmation_id = data.get("confirmation_id")

    confirmation = db.query(OrderConfirmation).filter(
        OrderConfirmation.confirmation_id == confirmation_id,
        OrderConfirmation.user_id == current_user.id,
        OrderConfirmation.used == False
    ).first()

    if not confirmation:
        raise HTTPException(status_code=404, detail="Invalid confirmation")

    if confirmation.expires_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Confirmation expired")

    if confirmation.payment_method == "COD":
        raise HTTPException(status_code=400, detail="COD already selected")

    # Reuse an existing Razorpay order if one was already created
    if confirmation.razorpay_order_id:
        return {
            "razorpay_order_id": confirmation.razorpay_order_id,
            "amount": int(round(confirmation.total_amount * 100)),
            "currency": "INR",
            "key_id": os.getenv("RAZORPAY_KEY_ID")
        }

    amount = int(round(confirmation.total_amount * 100))

    try:
        payment_order = razorpay_client.order.create({
            "amount": amount,
            "currency": "INR",
            "receipt": confirmation.confirmation_id
        })

        confirmation.payment_method = "RAZORPAY"
        confirmation.payment_status = "PENDING"
        confirmation.razorpay_order_id = payment_order["id"]

        db.commit()

        return {
            "razorpay_order_id": payment_order["id"],
            "amount": amount,
            "currency": "INR",
            "key_id": os.getenv("RAZORPAY_KEY_ID")
        }

    except Exception:
        logging.exception("Razorpay create-payment failed")
        db.rollback()
        raise HTTPException(
            status_code=502,
            detail="Unable to create Razorpay payment order"
        )
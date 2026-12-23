from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from models.users import User
from models.user_profiles import UserProfile
from models.restaurants import Restaurant
from models.dishes import Dish
from models.carts import Cart
from models.cart_items import CartItem

from routes.dependencies import get_db
from routes.auth import get_current_user

router = APIRouter()


# Add dish to cart
@router.post("/items")
def add_to_cart(
    data: dict,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dish = db.query(Dish).filter(
        Dish.id == data["dish_id"],
        Dish.available == True
    ).first()

    if not dish:
        raise HTTPException(status_code=404, detail="Dish not found or unavailable")

    restaurant = db.query(Restaurant).filter(
        Restaurant.id == dish.restaurant_id
    ).first()

    if not restaurant or not restaurant.is_open:
        raise HTTPException(status_code=400, detail="Restaurant is closed")

    profile = db.query(UserProfile).filter(
        UserProfile.user_id == user.id
    ).first()

    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")

    # Dietary restrictions
    if profile.diet == "veg" and (not dish.is_veg or dish.contains_egg):
        raise HTTPException(status_code=400, detail="Dish violates vegetarian preference")

    if profile.diet == "jain" and not dish.is_jain_friendly:
        raise HTTPException(status_code=400, detail="Dish is not Jain-friendly")

    if profile.diet == "eggetarian" and not (dish.is_veg or dish.contains_egg):
        raise HTTPException(status_code=400, detail="Dish violates eggetarian preference")

    # Allergen restrictions
    user_allergens = {a.lower() for a in (profile.allergens or [])}
    dish_allergens = {a.lower() for a in (dish.allergens or [])}

    if user_allergens.intersection(dish_allergens):
        raise HTTPException(status_code=400, detail="Dish contains an allergen in your profile")

    cart = db.query(Cart).filter(
        Cart.user_id == user.id,
        Cart.status == "ACTIVE"
    ).first()

    if not cart:
        cart = Cart(user_id=user.id, status="ACTIVE")
        db.add(cart)
        db.flush()

    # Keep one restaurant per cart
    existing_items = db.query(CartItem).filter(
        CartItem.cart_id == cart.id
    ).all()

    for item in existing_items:
        existing_dish = db.query(Dish).filter(
            Dish.id == item.dish_id
        ).first()

        if existing_dish and existing_dish.restaurant_id != dish.restaurant_id:
            raise HTTPException(
                status_code=400,
                detail="Your cart already contains dishes from another restaurant"
            )

    quantity = data.get("quantity", 1)

    if not isinstance(quantity, int) or quantity < 1:
        raise HTTPException(status_code=400, detail="Quantity must be a positive integer")

    cart_item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.dish_id == dish.id
    ).first()

    if cart_item:
        cart_item.quantity += quantity
    else:
        cart_item = CartItem(
            cart_id=cart.id,
            dish_id=dish.id,
            quantity=quantity,
            unit_price=dish.price
        )
        db.add(cart_item)

    db.commit()

    return {
        "message": "Item added to cart",
        "dish": dish.name,
        "quantity": cart_item.quantity
    }


# View cart
@router.get("/")
def view_cart(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cart = db.query(Cart).filter(
        Cart.user_id == user.id,
        Cart.status == "ACTIVE"
    ).first()

    if not cart:
        return {"items": [], "total": 0}

    items = db.query(CartItem).filter(
        CartItem.cart_id == cart.id
    ).all()

    result = []
    total = 0

    for item in items:
        dish = db.query(Dish).filter(Dish.id == item.dish_id).first()

        if dish:
            subtotal = item.quantity * item.unit_price
            total += subtotal

            result.append({
                "item_id": item.id,
                "dish_id": dish.id,
                "dish_name": dish.name,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "subtotal": subtotal
            })

    return {
        "cart_id": cart.id,
        "items": result,
        "total": round(total, 2)
    }


# Remove an item from cart
@router.delete("/items/{item_id}")
def remove_from_cart(
    item_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cart = db.query(Cart).filter(
        Cart.user_id == user.id,
        Cart.status == "ACTIVE"
    ).first()

    if not cart:
        raise HTTPException(status_code=404, detail="Active cart not found")

    item = db.query(CartItem).filter(
        CartItem.id == item_id,
        CartItem.cart_id == cart.id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    db.delete(item)
    db.commit()

    return {"message": "Item removed from cart"}


# Update cart item quantity
@router.patch("/items/{item_id}")
def update_cart_quantity(
    item_id: int,
    data: dict,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    quantity = data.get("quantity")

    if not isinstance(quantity, int) or quantity < 1:
        raise HTTPException(
            status_code=400,
            detail="Quantity must be a positive integer"
        )

    cart = db.query(Cart).filter(
        Cart.user_id == user.id,
        Cart.status == "ACTIVE"
    ).first()

    if not cart:
        raise HTTPException(status_code=404, detail="Active cart not found")

    item = db.query(CartItem).filter(
        CartItem.id == item_id,
        CartItem.cart_id == cart.id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    item.quantity = quantity
    db.commit()
    db.refresh(item)

    return {
        "message": "Cart quantity updated",
        "item_id": item.id,
        "quantity": item.quantity,
        "subtotal": round(item.quantity * item.unit_price, 2)
    }

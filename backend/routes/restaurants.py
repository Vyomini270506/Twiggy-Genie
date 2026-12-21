
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import SessionLocal
from models.restaurants import Restaurant
from models.dishes import Dish

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# 1. Get all restaurants
@router.get("/")
def get_restaurants(db: Session = Depends(get_db)):
    return db.query(Restaurant).all()


# 2. Search restaurants
@router.get("/search")
def search_restaurants(
    city: str = None,
    cuisine: str = None,
    min_rating: float = None,
    only_open: bool = False,
    db: Session = Depends(get_db)
):
    query = db.query(Restaurant)

    if city:
        query = query.filter(Restaurant.city.ilike(f"%{city}%"))

    if cuisine:
        query = query.filter(Restaurant.cuisine.ilike(f"%{cuisine}%"))

    if min_rating is not None:
        query = query.filter(Restaurant.rating >= min_rating)

    if only_open:
        query = query.filter(Restaurant.is_open == True)

    return query.all()


# 3. Get restaurant details
@router.get("/{restaurant_id}")
def get_restaurant(
    restaurant_id: str,
    db: Session = Depends(get_db)
):
    restaurant = db.query(Restaurant).filter(
        Restaurant.id == restaurant_id
    ).first()

    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    return restaurant


# 4. Get restaurant menu
@router.get("/{restaurant_id}/menu")
def get_menu(
    restaurant_id: str,
    db: Session = Depends(get_db)
):
    restaurant = db.query(Restaurant).filter(
        Restaurant.id == restaurant_id
    ).first()

    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    dishes = db.query(Dish).filter(
        Dish.restaurant_id == restaurant_id
    ).all()

    return {
        "restaurant": restaurant.name,
        "menu": dishes
    }

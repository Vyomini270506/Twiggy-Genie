from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from models.dishes import Dish
from routes.dependencies import get_db

router = APIRouter()


@router.get("/")
def get_dishes(db: Session = Depends(get_db)):
    return db.query(Dish).all()


@router.get("/search")
def search_dishes(
    name: str = None,
    cuisine: str = None,
    restaurant_id: str = None,
    is_veg: bool = None,
    is_jain_friendly: bool = None,
    max_price: float = None,
    spice_level: str = None,
    db: Session = Depends(get_db)
):
    query = db.query(Dish).filter(Dish.available == True)

    if name:
        query = query.filter(Dish.name.ilike(f"%{name}%"))

    if cuisine:
        query = query.filter(Dish.cuisine.ilike(f"%{cuisine}%"))

    if restaurant_id:
        query = query.filter(Dish.restaurant_id == restaurant_id)

    if is_veg is not None:
        query = query.filter(Dish.is_veg == is_veg)

    if is_jain_friendly is not None:
        query = query.filter(Dish.is_jain_friendly == is_jain_friendly)

    if max_price is not None:
        query = query.filter(Dish.price <= max_price)

    if spice_level:
        query = query.filter(Dish.spice_level.ilike(spice_level))

    return query.all()


@router.get("/{dish_id}")
def get_dish(
    dish_id: str,
    db: Session = Depends(get_db)
):
    return db.query(Dish).filter(Dish.id == dish_id).first()
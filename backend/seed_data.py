import json
from database import SessionLocal
from models.restaurants import Restaurant
from models.dishes import Dish

# Load dataset
with open("dataset.json", "r", encoding="utf-8") as file:
    data = json.load(file)

db = SessionLocal()

try:
    # Insert restaurants
    for item in data["restaurants"]:
        restaurant = Restaurant(
            id=item["restaurant_id"],
            name=item["name"],
            city=item["city"],
            state=item["state"],
            address=item["address"],
            cuisine=item["cuisine"],
            description=item["description"],
            rating=item["rating"],
            price_level=item["price_level"],
            is_veg_only=item["is_veg_only"],
            is_open=item["is_open"],
            avg_prep_time_min=item["avg_prep_time_min"],
            delivery_radius_km=item["delivery_radius_km"],
            latitude=item["latitude"],
            longitude=item["longitude"]
        )
        db.add(restaurant)

    db.commit()

    # Insert dishes
    for item in data["dishes"]:
        dish = Dish(
            id=item["dish_id"],
            restaurant_id=item["restaurant_id"],
            name=item["name"],
            description=item["description"],
            cuisine=item["cuisine"],
            is_veg=item["is_veg"],
            is_jain_friendly=item["is_jain_friendly"],
            contains_egg=item["contains_egg"],
            spice_level=item["spice_level"],
            allergens=item["allergens"],
            price=item["price"],
            currency=item["currency"],
            prep_time_min=item["prep_time_min"],
            rating=item["rating"],
            available=item["available"]
        )
        db.add(dish)

    db.commit()

    print("120 restaurants and 3000 dishes imported successfully!")

except Exception as e:
    db.rollback()
    print("Import failed:", e)

finally:
    db.close()
from sqlalchemy import Column, String, Float, Boolean, ForeignKey, Integer, JSON
from database import Base

class Dish(Base):
    __tablename__ = "dishes"

    id = Column(String, primary_key=True, index=True)
    restaurant_id = Column(String, ForeignKey("restaurants.id"), nullable=False)

    name = Column(String, nullable=False)
    description = Column(String)
    cuisine = Column(String)

    is_veg = Column(Boolean)
    is_jain_friendly = Column(Boolean)
    contains_egg = Column(Boolean)

    spice_level = Column(String)
    allergens = Column(JSON)

    price = Column(Float, nullable=False)
    currency = Column(String, default="INR")
    prep_time_min = Column(Integer)
    rating = Column(Float)
    available = Column(Boolean, default=True)
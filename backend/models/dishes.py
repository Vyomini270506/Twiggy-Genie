from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey
from database import Base

class Dish(Base):
    __tablename__ = "dishes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String)
    price = Column(Float, nullable=False)
    cuisine = Column(String)
    is_veg = Column(Boolean, default=True)
    is_available = Column(Boolean, default=True)

    restaurant_id = Column(Integer, ForeignKey("restaurants.id"), nullable=False)
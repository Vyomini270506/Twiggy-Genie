from sqlalchemy import Column, String, Float, Boolean, Integer
from database import Base

class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(String, primary_key=True, index=True)

    name = Column(String, nullable=False)
    city = Column(String)
    state = Column(String)
    address = Column(String)
    cuisine = Column(String)
    description = Column(String)

    rating = Column(Float)
    price_level = Column(String)
    is_veg_only = Column(Boolean)
    is_open = Column(Boolean, default=True)

    avg_prep_time_min = Column(Integer)
    delivery_radius_km = Column(Float)

    latitude = Column(Float)
    longitude = Column(Float)
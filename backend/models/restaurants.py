from sqlalchemy import Column, Integer, String, Float, Boolean
from database import Base

class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    cuisine = Column(String, nullable=False)
    rating = Column(Float)
    address = Column(String)
    is_open = Column(Boolean, default=True)
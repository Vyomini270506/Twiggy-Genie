from sqlalchemy import Column, Integer, String, Float, ForeignKey, JSON
from database import Base

class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)

    diet = Column(String, nullable=False)
    allergens = Column(JSON, default=list)
    city = Column(String, nullable=False)
    budget = Column(Float, default=500)
    address = Column(String)

from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Float, Boolean
from sqlalchemy.sql import func
from database import Base


class GroupOrder(Base):
    __tablename__ = "group_orders"

    id = Column(Integer, primary_key=True, index=True)

    host_user_id = Column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    restaurant_id = Column(
        String, ForeignKey("restaurants.id"), nullable=False
    )

    invite_code = Column(
        String, unique=True, nullable=False, index=True
    )

    status = Column(String, default="OPEN")

    budget_limit = Column(Float, nullable=True)

    expires_at = Column(DateTime(timezone=True), nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    confirmation_requested = Column(
        Boolean, default=False, nullable=False
    )

    final_order_id = Column(
        Integer, ForeignKey("orders.id"), nullable=True
    )

from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Boolean
from sqlalchemy.sql import func
from database import Base


class GroupOrderConfirmation(Base):
    __tablename__ = "group_order_confirmations"

    id = Column(Integer, primary_key=True, index=True)

    confirmation_id = Column(
        String, unique=True, nullable=False, index=True
    )

    group_order_id = Column(
        Integer, ForeignKey("group_orders.id"), nullable=False
    )

    user_id = Column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    cart_snapshot = Column(String, nullable=False)
    total_amount = Column(Float, nullable=False)

    expires_at = Column(DateTime(timezone=True), nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
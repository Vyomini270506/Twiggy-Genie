
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Boolean
from sqlalchemy.sql import func
from database import Base


class GroupMember(Base):
    __tablename__ = "group_members"

    id = Column(Integer, primary_key=True, index=True)

    group_order_id = Column(
        Integer, ForeignKey("group_orders.id"), nullable=False
    )

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    joined_at = Column(DateTime(timezone=True), server_default=func.now())

    confirmed = Column(Boolean, default=False, nullable=False)

    confirmed_at = Column(DateTime(timezone=True), nullable=True)

from sqlalchemy import Column, Integer, ForeignKey, Text, DateTime, Index
from sqlalchemy.sql import func

from database import Base


class GroupMessage(Base):
    __tablename__ = "group_messages"

    id = Column(Integer, primary_key=True, index=True)

    group_order_id = Column(
        Integer,
        ForeignKey("group_orders.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    message = Column(Text, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    __table_args__ = (
        Index("ix_group_messages_group_created", "group_order_id", "created_at"),
    )
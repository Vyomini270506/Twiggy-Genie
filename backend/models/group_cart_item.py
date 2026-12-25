
from sqlalchemy import Column, Integer, String, ForeignKey, Float
from database import Base


class GroupCartItem(Base):
    __tablename__ = "group_cart_items"

    id = Column(Integer, primary_key=True, index=True)

    group_order_id = Column(
        Integer, ForeignKey("group_orders.id"), nullable=False
    )

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    dish_id = Column(String, ForeignKey("dishes.id"), nullable=False)

    dish_name = Column(String, nullable=True)

    quantity = Column(Integer, default=1)

    unit_price = Column(Float, nullable=False)

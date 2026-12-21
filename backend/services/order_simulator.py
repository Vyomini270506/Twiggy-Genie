
import time

from database import SessionLocal
from models.orders import Order
from models.order_status_history import OrderStatusHistory


def simulate_order_status(order_id: int):
    statuses = [
        "ACCEPTED",
        "PREPARING",
        "OUT_FOR_DELIVERY",
        "DELIVERED"
    ]

    for status in statuses:
        time.sleep(5)

        db = SessionLocal()

        try:
            order = db.query(Order).filter(
                Order.id == order_id
            ).with_for_update().first()

            if not order or order.status in ["CANCELLED", "DELIVERED"]:
                return

            order.status = status

            db.add(OrderStatusHistory(
                order_id=order.id,
                status=status
            ))

            db.commit()

        finally:
            db.close()


"""
What this does:
- Waits 5 seconds.
- Updates the order to the next status.
- Records every status change in order_status_history.
- Repeats until DELIVERED.
- Stops if the order is cancelled.
For now, total simulation time is approximately 20 seconds.
"""
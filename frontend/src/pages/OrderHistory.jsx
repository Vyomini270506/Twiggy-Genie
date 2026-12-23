
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, ArrowRight, ShoppingBag } from "lucide-react";
import { getOrderHistory } from "../services/orderService";

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const data = await getOrderHistory();
        setOrders(data);
      } catch (err) {
        setError(
          err.response?.data?.detail || "Unable to load your orders."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const getStatusStyle = (status) => {
    switch (status) {
      case "DELIVERED":
        return "bg-green-100 text-green-700";
      case "CANCELLED":
        return "bg-red-100 text-red-700";
      case "OUT_FOR_DELIVERY":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-yellow-100 text-yellow-700";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading your orders...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-600">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-4xl mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            My Orders
          </h1>
          <p className="text-gray-500 mt-2">
            Track and manage your previous orders.
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center shadow-sm">
            <ShoppingBag size={48} className="mx-auto text-gray-400 mb-4" />
            <h2 className="text-xl font-semibold">
              No orders yet
            </h2>
            <p className="text-gray-500 mt-2">
              Your delicious journey starts here!
            </p>
            <Link
              to="/restaurants"
              className="inline-block mt-6 bg-orange-500 text-white px-6 py-3 rounded-xl hover:bg-orange-600"
            >
              Explore Restaurants
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => (
              <div
                key={order.order_id}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
              >
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Package className="text-orange-500" size={20} />
                      <h2 className="font-semibold text-lg">
                        Order #{order.order_id}
                      </h2>
                    </div>

                    <p className="text-sm text-gray-500 mt-2">
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>

                  <span
                    className={`h-fit px-3 py-1 rounded-full text-sm font-medium ${getStatusStyle(order.status)}`}
                  >
                    {order.status.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="border-t my-4" />

                <div className="space-y-2">
                  {order.items.map((item, index) => (
                    <div
                      key={index}
                      className="flex justify-between text-sm"
                    >
                      <span className="text-gray-700">
                        {item.dish_name} × {item.quantity}
                      </span>
                      <span className="font-medium">
                        ₹{item.unit_price * item.quantity}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t my-4" />

                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-gray-500 text-sm">
                      Total Amount
                    </p>
                    <p className="text-xl font-bold">
                      ₹{order.total}
                    </p>
                  </div>

                  <Link
                    to={`/orders/${order.order_id}`}
                    className="flex items-center gap-2 text-orange-600 font-medium hover:text-orange-700"
                  >
                    View Details
                    <ArrowRight size={17} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { CheckCircle2, Clock, Package, Truck } from "lucide-react";

import { getOrder } from "../services/orderService";

const statuses = [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const statusLabels = {
  PLACED: "Order placed",
  ACCEPTED: "Restaurant accepted",
  PREPARING: "Preparing your food",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
};

export default function OrderTracking() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let timer;

    const fetchOrder = async () => {
      try {
        const data = await getOrder(orderId);

        if (!active) return;

        setOrder(data);
        setError("");

        if (data.status !== "DELIVERED") {
          timer = setTimeout(fetchOrder, 5000);
        }
      } catch (err) {
        if (!active) return;

        if (err.response?.status === 401) {
          navigate("/login");
          return;
        }

        setError(
          err.response?.data?.detail || "Could not fetch order status."
        );
      }
    };

    fetchOrder();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [orderId, navigate]);

  if (error && !order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <p className="text-red-500">{error}</p>
        <Link to="/restaurants" className="text-orange-600">
          Browse restaurants
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-gray-500">
        Fetching your order...
      </div>
    );
  }

  const currentIndex = statuses.indexOf(order.status);

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm p-8 mb-6 text-center">
          <div className="inline-flex items-center justify-center bg-orange-100 rounded-full p-4 mb-4">
            <CheckCircle2 size={36} className="text-orange-500" />
          </div>

          <h1 className="text-3xl font-bold">
            {order.status === "DELIVERED"
              ? "Order delivered!"
              : "Order placed successfully!"}
          </h1>

          <p className="text-gray-500 mt-2">
            Order #{order.order_id}
          </p>

          <p className="text-orange-600 font-semibold mt-4">
            {statusLabels[order.status] || order.status}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
          <h2 className="text-xl font-bold mb-6">Order progress</h2>

          <div className="space-y-6">
            {statuses.map((status, index) => {
              const completed = currentIndex >= index;
              const isCurrent = currentIndex === index;

              return (
                <div key={status} className="flex gap-4 items-start">
                  <div
                    className={`rounded-full p-2 ${
                      completed
                        ? "bg-orange-100 text-orange-600"
                        : "bg-gray-100 text-gray-400"
                    }`}
                  >
                    {index === 0 && <Package size={20} />}
                    {index === 1 && <CheckCircle2 size={20} />}
                    {index === 2 && <Clock size={20} />}
                    {index === 3 && <Truck size={20} />}
                    {index === 4 && <CheckCircle2 size={20} />}
                  </div>

                  <div>
                    <p
                      className={`font-semibold ${
                        completed ? "text-gray-900" : "text-gray-400"
                      }`}
                    >
                      {statusLabels[status]}
                    </p>

                    {isCurrent && (
                      <p className="text-sm text-orange-600 mt-1">
                        Current status
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {error && (
            <p className="text-red-500 text-sm mt-5">
              Status refresh failed: {error}. Retrying...
            </p>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Order details</h2>

          <div className="space-y-3">
            {order.items?.map((item, index) => (
              <div
                key={`${item.dish_id}-${index}`}
                className="flex justify-between gap-4"
              >
                <span className="text-gray-600">
                  {item.dish_name} × {item.quantity}
                </span>
                <span className="font-medium">
                  ₹{(
                    Number(item.unit_price) * Number(item.quantity)
                  ).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t mt-5 pt-4 flex justify-between font-bold">
            <span>Total</span>
            <span>₹{Number(order.total).toFixed(2)}</span>
          </div>

          <div className="mt-5">
            <p className="text-sm text-gray-500">Delivery address</p>
            <p className="mt-1">{order.delivery_address}</p>
          </div>
        </div>

        {order.status_history?.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
            <h2 className="text-xl font-bold mb-4">Status history</h2>

            <div className="space-y-3">
              {order.status_history.map((entry, index) => (
                <div
                  key={index}
                  className="flex justify-between gap-4 text-sm"
                >
                  <span>{statusLabels[entry.status] || entry.status}</span>
                  <span className="text-gray-400">
                    {new Date(entry.changed_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <Link
          to="/restaurants"
          className="block text-center bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl"
        >
          Order more food
        </Link>
      </div>
    </div>
  );
}

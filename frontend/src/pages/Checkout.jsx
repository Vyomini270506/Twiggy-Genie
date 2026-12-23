
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, MapPin, ShoppingBag } from "lucide-react";

import { previewOrder, placeOrder } from "../services/orderService";

export default function Checkout() {
  const navigate = useNavigate();

  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [additionalConfirmed, setAdditionalConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(600);

  useEffect(() => {
    const loadPreview = async () => {
      try {
        const data = await previewOrder();
        setPreview(data);
      } catch (err) {
        if (err.response?.status === 401) {
          navigate("/login");
          return;
        }

        setError(
          err.response?.data?.detail || "Could not generate order preview."
        );
      } finally {
        setLoading(false);
      }
    };

    loadPreview();
  }, [navigate]);

  useEffect(() => {
    if (!preview || secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [preview, secondsLeft]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
  };

  const handlePlaceOrder = async () => {
    if (!preview?.confirmation_id) {
      setError("Order confirmation is missing. Generate a new preview.");
      return;
    }

    if (secondsLeft <= 0) {
      setError("Your preview has expired. Please generate a new one.");
      return;
    }

    if (preview.requires_confirmation && !additionalConfirmed) {
      setError("Please provide the additional confirmation first.");
      return;
    }

    try {
      setPlacing(true);
      setError("");

      const result = await placeOrder(
        preview.confirmation_id,
        preview.requires_confirmation
      );

      navigate(`/orders/${result.order_id}`, {
        state: { placedOrder: result },
      });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Could not place your order. Please generate a fresh preview."
      );
    } finally {
      setPlacing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-gray-500">
        Preparing your order preview...
      </div>
    );
  }

  if (error && !preview) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <p className="text-red-500">{error}</p>
        <Link to="/cart" className="text-orange-600 font-semibold">
          Return to cart
        </Link>
      </div>
    );
  }

  if (!preview) return null;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <Link
          to="/cart"
          className="flex items-center gap-2 text-orange-600 mb-6"
        >
          <ArrowLeft size={18} />
          Back to cart
        </Link>

        <h1 className="text-3xl font-bold mb-2">Review your order</h1>
        <p className="text-gray-500 mb-8">
          Check everything before placing your order.
        </p>

        <div className="bg-white rounded-2xl shadow-sm p-6 mb-5">
          <div className="flex items-center gap-2 mb-5">
            <ShoppingBag className="text-orange-500" />
            <h2 className="text-xl font-semibold">Order items</h2>
          </div>

          <div className="space-y-4">
            {preview.items?.map((item, index) => (
              <div
                key={`${item.dish_id}-${index}`}
                className="flex justify-between gap-4 border-b pb-4 last:border-0"
              >
                <div>
                  <p className="font-medium">{item.dish_name}</p>
                  <p className="text-sm text-gray-500">
                    ₹{Number(item.unit_price).toFixed(2)} × {item.quantity}
                  </p>
                </div>

                <p className="font-semibold">
                  ₹{(
                    Number(item.unit_price) * Number(item.quantity)
                  ).toFixed(2)}
                </p>
              </div>
            ))}
          </div>

          <div className="border-t mt-4 pt-4 flex justify-between text-xl font-bold">
            <span>Total</span>
            <span>₹{Number(preview.total).toFixed(2)}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6 mb-5">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="text-orange-500" />
            <h2 className="text-xl font-semibold">Delivery address</h2>
          </div>

          <p className="text-gray-600">
            {preview.delivery_address || "No delivery address provided."}
          </p>

          <Link
            to="/profile"
            className="inline-block text-sm text-orange-600 mt-3 font-medium"
          >
            Edit address
          </Link>
        </div>

        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 mb-5">
          <div className="flex items-center gap-2 text-orange-700 font-semibold">
            <Clock size={19} />
            Confirmation expires in {formatTime(secondsLeft)}
          </div>
          <p className="text-sm text-orange-700 mt-2">
            Your confirmation ID is valid for 10 minutes. If it expires,
            generate a new preview.
          </p>
        </div>

        {preview.requires_confirmation && (
          <div className="bg-white border border-orange-200 rounded-2xl p-5 mb-5">
            <p className="font-semibold mb-3">
              Additional confirmation required
            </p>

            <p className="text-sm text-gray-600 mb-4">
              {preview.confirmation_message ||
                "Your order requires additional approval because it exceeds the applicable budget limit."}
            </p>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={additionalConfirmed}
                onChange={(e) => setAdditionalConfirmed(e.target.checked)}
                className="mt-1 accent-orange-500"
              />
              <span className="text-sm">
                I understand and explicitly approve this order amount.
              </span>
            </label>
          </div>
        )}

        {error && (
          <p className="text-red-500 text-sm mb-4">{error}</p>
        )}

        <button
          onClick={handlePlaceOrder}
          disabled={
            placing ||
            secondsLeft <= 0 ||
            (preview.requires_confirmation && !additionalConfirmed)
          }
          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-4 rounded-xl disabled:opacity-50"
        >
          {placing
            ? "Placing order..."
            : `Confirm and place order · ₹${Number(preview.total).toFixed(2)}`}
        </button>

        <p className="text-xs text-gray-400 text-center mt-3">
          Your order will only be placed after you confirm.
        </p>
      </div>
    </div>
  );
}

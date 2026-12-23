
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Trash2, ShoppingBag, ArrowLeft, RefreshCw, Plus, Minus
} from "lucide-react";

import {
  getCart,
  removeCartItem,
  updateCartQuantity
} from "../services/cartService";

export default function Cart() {
  const navigate = useNavigate();

  const [cart, setCart] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  const fetchCart = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getCart();

      setCart({
        ...data,
        items: data.items || [],
        total: data.total || 0,
      });
    } catch (err) {
      if (err.response?.status === 401 || !localStorage.getItem("twiggy_access_token")) {
        setError("Please log in to view your cart.");
      } else {
        setError(err.response?.data?.detail || "Could not load your cart.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleRemove = async (itemId) => {
    try {
      setRemovingId(itemId);
      await removeCartItem(itemId);
      await fetchCart();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not remove this item.");
    } finally {
      setRemovingId(null);
    }
  };

  const handleQuantityChange = async (item, change) => {
    const newQuantity = item.quantity + change;

    if (newQuantity < 1) return;

    try {
      setUpdatingId(item.item_id);
      setError("");

      await updateCartQuantity(item.item_id, newQuantity);
      await fetchCart();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not update quantity.");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-gray-500">
        Loading your cart...
      </div>
    );
  }

  if (error && !cart.items.length) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-red-500">{error}</p>
        {!localStorage.getItem("twiggy_access_token") ? (
          <button onClick={() => navigate("/login")} className="bg-orange-500 text-white px-6 py-2 rounded-xl">
            Log in
          </button>
        ) : (
          <button onClick={fetchCart} className="bg-orange-500 text-white px-6 py-2 rounded-xl">
            Try again
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Your Cart</h1>
            <p className="text-gray-500 mt-1">
              {cart.items.length} item(s) in your cart
            </p>
          </div>

          <Link to="/restaurants" className="flex items-center gap-2 text-orange-600 hover:text-orange-700">
            <ArrowLeft size={18} />
            Continue shopping
          </Link>
        </div>

        {error && <p className="mb-4 text-red-500">{error}</p>}

        {cart.items.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
            <ShoppingBag size={52} className="mx-auto text-gray-300 mb-4" />
            <h2 className="text-xl font-semibold">Your cart is empty</h2>
            <p className="text-gray-500 mt-2 mb-6">
              Looks like you haven't added anything yet.
            </p>
            <Link to="/restaurants" className="inline-block bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-xl">
              Explore restaurants
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {cart.items.map((item) => (
                <div
                  key={item.item_id}
                  className="bg-white rounded-2xl shadow-sm p-5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900">
                      {item.dish_name}
                    </h3>

                    <p className="text-sm text-gray-500 mt-1">
                      ₹{Number(item.unit_price).toFixed(2)} each
                    </p>

                    <p className="font-semibold text-gray-800 mt-2">
                      ₹{Number(item.subtotal).toFixed(2)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center border rounded-xl">
                      <button
                        onClick={() => handleQuantityChange(item, -1)}
                        disabled={updatingId === item.item_id || item.quantity <= 1}
                        className="p-2 hover:bg-gray-100 rounded-l-xl disabled:opacity-40"
                      >
                        <Minus size={16} />
                      </button>

                      <span className="px-3 font-semibold">
                        {item.quantity}
                      </span>

                      <button
                        onClick={() => handleQuantityChange(item, 1)}
                        disabled={updatingId === item.item_id}
                        className="p-2 hover:bg-gray-100 rounded-r-xl disabled:opacity-40"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <button
                      onClick={() => handleRemove(item.item_id)}
                      disabled={removingId === item.item_id || updatingId === item.item_id}
                      className="p-3 text-red-500 hover:bg-red-50 rounded-xl disabled:opacity-50"
                      title="Remove item"
                    >
                      {removingId === item.item_id ? (
                        <RefreshCw size={19} className="animate-spin" />
                      ) : (
                        <Trash2 size={19} />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6 h-fit">
              <h2 className="text-xl font-bold mb-5">Order Summary</h2>

              <div className="flex justify-between text-gray-600 mb-3">
                <span>Items</span>
                <span>{cart.items.reduce((sum, item) => sum + item.quantity, 0)}</span>
              </div>

              <div className="flex justify-between text-gray-600 mb-4">
                <span>Subtotal</span>
                <span>₹{Number(cart.total).toFixed(2)}</span>
              </div>

              <div className="border-t pt-4 flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>₹{Number(cart.total).toFixed(2)}</span>
              </div>

              <button
                onClick={() => navigate("/checkout")}
                className="w-full mt-6 bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl transition"
              >
                Proceed to checkout
              </button>

              <p className="text-xs text-gray-400 text-center mt-3">
                Delivery charges and final amount will be confirmed at checkout.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

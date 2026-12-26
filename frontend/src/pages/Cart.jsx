import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Trash2,
  ShoppingBag,
  ArrowLeft,
  RefreshCw,
  Plus,
  Minus,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import {
  getCart,
  removeCartItem,
  updateCartQuantity,
} from "../services/cartService";
import {
  Reveal,
  Magnetic,
  PLAYFUL_SPRING,
  BOUNCY_SPRING,
} from "../components/ScrollEffects";
import { SplitCharHeading, TextScramble } from "../components/TextAnimations";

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
      if (
        err.response?.status === 401 ||
        !localStorage.getItem("twiggy_access_token")
      ) {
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

  const totalUnits = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
        <div className="skeleton mb-8 h-12 w-52" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="skeleton h-28" />
            <div className="skeleton h-28" />
          </div>
          <div className="skeleton h-72" />
        </div>
      </main>
    );
  }

  if (error && !cart.items.length) {
    return (
      <main className="flex min-h-[65vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <AlertCircle size={26} className="text-pink-600" />
        <p className="text-sm font-medium text-[#120722]">{error}</p>
        {!localStorage.getItem("twiggy_access_token") ? (
          <button
            onClick={() => navigate("/login")}
            className="brand-gradient-hover h-11 px-7 text-xs font-semibold uppercase tracking-[0.12em] text-white"
          >
            Log in
          </button>
        ) : (
          <button
            onClick={fetchCart}
            className="brand-gradient-hover h-11 px-7 text-xs font-semibold uppercase tracking-[0.12em] text-white"
          >
            Try again
          </button>
        )}
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8F4FF] px-4 py-12 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-6xl">
        <div className="animate-fade-in mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-purple-950/15 pb-6">
          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-violet-700">
              <TextScramble text="Checkout Bag" />
            </p>
            <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] text-[#120722] sm:text-6xl">
              <SplitCharHeading text="Your Cart" hoverColor="#ec4899" stagger={0.032} />
            </h1>
            <p className="mt-2 font-mono text-xs uppercase tracking-[0.14em] tabular-nums text-purple-900/55">
              {String(cart.items.length).padStart(2, "0")}{" "}
              {cart.items.length === 1 ? "Line Item" : "Line Items"}
            </p>
          </div>

          <Link
            to="/restaurants"
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-purple-950/65 transition-colors hover:text-violet-700"
          >
            <ArrowLeft size={14} />
            Continue shopping
          </Link>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-2.5 border border-pink-400 bg-pink-50 px-4 py-3 text-sm text-pink-900">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {cart.items.length === 0 ? (
          <Reveal>
            <div className="border border-dashed border-purple-950/25 bg-white px-6 py-20 text-center">
              <ShoppingBag size={28} className="mx-auto mb-4 text-purple-400" />
              <h2 className="font-display text-3xl font-bold uppercase text-[#120722]">
                Your cart is empty
              </h2>
              <p className="mt-2 text-sm text-purple-950/60">
                Looks like you haven't added anything yet.
              </p>
              <Link
                to="/restaurants"
                className="brand-gradient-hover mt-7 inline-flex h-11 items-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.12em] text-white"
              >
                Explore restaurants
                <ArrowRight size={14} />
              </Link>
            </div>
          </Reveal>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
            {/* Cart Ledger */}
            <Reveal className="lg:col-span-2">
              <div className="divide-y divide-purple-950/12 border border-purple-950/15 bg-white">
                <AnimatePresence initial={false}>
                  {cart.items.map((item) => (
                    <motion.div
                      key={item.item_id}
                      layout
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 40, height: 0, paddingTop: 0, paddingBottom: 0 }}
                      transition={PLAYFUL_SPRING}
                      className="flex flex-wrap items-center justify-between gap-4 overflow-hidden p-6 transition-colors hover:bg-[#F8F4FF]/60"
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-2xl font-bold uppercase text-[#120722]">
                          {item.dish_name}
                        </h3>
                        <p className="mt-1 font-mono text-xs tabular-nums text-purple-900/55">
                          ₹{Number(item.unit_price).toFixed(2)} EACH
                        </p>
                        <motion.p
                          key={item.subtotal}
                          initial={{ scale: 1.16, color: "#ec4899" }}
                          animate={{ scale: 1, color: "#5b21b6" }}
                          transition={BOUNCY_SPRING}
                          className="mt-2 inline-block font-mono text-sm font-semibold tabular-nums"
                        >
                          ₹{Number(item.subtotal).toFixed(2)}
                        </motion.p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center border border-purple-950/20 bg-[#F8F4FF]">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.82 }}
                            transition={BOUNCY_SPRING}
                            onClick={() => handleQuantityChange(item, -1)}
                            disabled={
                              updatingId === item.item_id || item.quantity <= 1
                            }
                            aria-label={`Decrease quantity of ${item.dish_name}`}
                            className="flex h-9 w-9 items-center justify-center text-[#120722] transition-colors hover:bg-purple-200/60 disabled:opacity-35"
                          >
                            <Minus size={13} />
                          </motion.button>

                          <motion.span
                            key={item.quantity}
                            initial={{ scale: 1.45, y: -3 }}
                            animate={{ scale: 1, y: 0 }}
                            transition={PLAYFUL_SPRING}
                            className="min-w-[2.25rem] text-center font-mono text-sm font-semibold tabular-nums text-[#120722]"
                          >
                            {item.quantity}
                          </motion.span>

                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.82 }}
                            transition={BOUNCY_SPRING}
                            onClick={() => handleQuantityChange(item, 1)}
                            disabled={updatingId === item.item_id}
                            aria-label={`Increase quantity of ${item.dish_name}`}
                            className="flex h-9 w-9 items-center justify-center text-[#120722] transition-colors hover:bg-purple-200/60 disabled:opacity-35"
                          >
                            <Plus size={13} />
                          </motion.button>
                        </div>

                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.1, rotate: 8 }}
                          whileTap={{ scale: 0.86 }}
                          transition={PLAYFUL_SPRING}
                          onClick={() => handleRemove(item.item_id)}
                          disabled={
                            removingId === item.item_id ||
                            updatingId === item.item_id
                          }
                          className="flex h-9 w-9 items-center justify-center border border-purple-950/15 text-purple-950/50 transition-colors hover:border-pink-500 hover:text-pink-600 disabled:opacity-50"
                          title="Remove item"
                          aria-label={`Remove ${item.dish_name}`}
                        >
                          {removingId === item.item_id ? (
                            <RefreshCw size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </motion.button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </Reveal>

            {/* Dark Onyx-Plum Sticky Summary */}
            <Reveal delay={100} className="lg:sticky lg:top-24">
              <aside className="bg-[#0A0512] p-7 text-white">
                <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-pink-300">
                  Receipt Preview
                </p>
                <h2 className="font-display text-3xl font-bold uppercase text-white">
                  Order Summary
                </h2>

                <div className="mt-6 space-y-3 border-t border-purple-300/15 pt-5 text-sm">
                  <div className="flex justify-between text-purple-200/75">
                    <span>Items</span>
                    <span className="font-mono tabular-nums text-white">
                      {totalUnits}
                    </span>
                  </div>

                  <div className="flex justify-between text-purple-200/75">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums text-white">
                      ₹{Number(cart.total).toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex items-baseline justify-between border-t border-purple-300/15 pt-5">
                  <span className="font-mono text-xs uppercase tracking-[0.14em] text-purple-200/75">
                    Total
                  </span>
                  <span className="brand-gradient-text-light font-mono text-2xl font-bold tabular-nums">
                    ₹{Number(cart.total).toFixed(2)}
                  </span>
                </div>

                <Magnetic strength={0.14} className="mt-7 w-full">
                  <button
                    onClick={() => navigate("/checkout")}
                    className="brand-gradient-hover group flex h-12 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white"
                  >
                    Proceed to checkout
                    <ArrowRight
                      size={15}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </button>
                </Magnetic>

                <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-purple-300/50">
                  Final amount confirmed at checkout
                </p>
              </aside>
            </Reveal>
          </div>
        )}
      </div>
    </main>
  );
}

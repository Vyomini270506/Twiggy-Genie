import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  MapPin,
  ShoppingBag,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { motion } from "framer-motion";
import { previewOrder, placeOrder } from "../services/orderService";
import {
  Reveal,
  Magnetic,
  fireCelebration,
  PLAYFUL_SPRING,
} from "../components/ScrollEffects";
import { SplitCharHeading, TextScramble } from "../components/TextAnimations";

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

      fireCelebration();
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
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="skeleton mb-6 h-4 w-28" />
        <div className="skeleton mb-8 h-12 w-64" />
        <div className="space-y-4">
          <div className="skeleton h-48" />
          <div className="skeleton h-28" />
        </div>
      </main>
    );
  }

  if (error && !preview) {
    return (
      <main className="flex min-h-[65vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <AlertCircle size={26} className="text-pink-600" />
        <p className="text-sm font-medium text-[#120722]">{error}</p>
        <Link
          to="/cart"
          className="text-xs font-semibold uppercase tracking-[0.12em] text-violet-700 hover:text-pink-600"
        >
          Return to cart
        </Link>
      </main>
    );
  }

  if (!preview) return null;

  const isExpiringSoon = secondsLeft <= 120;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8F4FF] px-4 py-12 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/cart"
          className="mb-6 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-purple-950/60 transition-colors hover:text-violet-700"
        >
          <ArrowLeft size={14} />
          Back to cart
        </Link>

        <div className="animate-fade-in border-b border-purple-950/15 pb-6">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-violet-700">
            <TextScramble text="Final Step" />
          </p>
          <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] text-[#120722]">
            <SplitCharHeading
              text="Review your order"
              hoverColor="#9333ea"
              stagger={0.024}
            />
          </h1>
          <p className="mt-2 text-sm text-purple-950/60">
            Verify your items, address, and total before confirming.
          </p>
        </div>

        <div className="mt-8 space-y-6">
          {/* Items Card */}
          <Reveal>
            <section className="border border-purple-950/15 bg-white">
              <div className="flex items-center gap-2.5 border-b border-purple-950/12 px-6 py-4">
                <ShoppingBag size={16} className="text-violet-700" />
                <h2 className="font-display text-xl font-bold uppercase text-[#120722]">
                  Order items
                </h2>
              </div>

              <div className="divide-y divide-purple-950/10 px-6">
                {preview.items?.map((item, index) => (
                  <div
                    key={`${item.dish_id}-${index}`}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#120722]">
                        {item.dish_name}
                      </p>
                      <p className="mt-0.5 font-mono text-xs tabular-nums text-purple-900/55">
                        ₹{Number(item.unit_price).toFixed(2)} × {item.quantity}
                      </p>
                    </div>

                    <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[#120722]">
                      ₹
                      {(
                        Number(item.unit_price) * Number(item.quantity)
                      ).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between bg-[#0A0512] px-6 py-5 text-white">
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-purple-200/75">
                  Total
                </span>
                <span className="brand-gradient-text-light font-mono text-2xl font-bold tabular-nums">
                  ₹{Number(preview.total).toFixed(2)}
                </span>
              </div>
            </section>
          </Reveal>

          {/* Delivery Address */}
          <Reveal delay={60}>
            <section className="border border-purple-950/15 bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <MapPin
                    size={17}
                    className="mt-0.5 shrink-0 text-violet-700"
                  />
                  <div>
                    <h2 className="font-display text-xl font-bold uppercase text-[#120722]">
                      Delivery address
                    </h2>
                    <p className="mt-1.5 text-sm leading-6 text-purple-950/70">
                      {preview.delivery_address ||
                        "No delivery address provided."}
                    </p>
                  </div>
                </div>

                <Link
                  to="/profile"
                  className="link-underline shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-violet-700"
                >
                  Edit
                </Link>
              </div>
            </section>
          </Reveal>

          {/* Expiry Notice */}
          <Reveal delay={110}>
            <div
              className={`border p-5 ${
                isExpiringSoon
                  ? "border-pink-500 bg-pink-50"
                  : "border-violet-400/50 bg-[#F1E9FF]"
              }`}
            >
              <div
                className={`flex items-center justify-between gap-4 ${
                  isExpiringSoon ? "text-pink-900" : "text-[#120722]"
                }`}
              >
                <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em]">
                  <Clock size={15} />
                  Confirmation expires in
                </span>
                <span className="font-mono text-lg font-bold tabular-nums">
                  {formatTime(secondsLeft)}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-purple-950/65">
                Your confirmation ID is valid for 10 minutes. If it expires,
                generate a new preview.
              </p>
            </div>
          </Reveal>

          {/* Budget / Additional Confirmation */}
          {preview.requires_confirmation && (
            <Reveal delay={150}>
              <section className="border border-pink-400/70 bg-white p-6">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    size={18}
                    className="mt-0.5 shrink-0 text-pink-600"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xl font-bold uppercase text-[#120722]">
                      Additional confirmation required
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-purple-950/65">
                      {preview.confirmation_message ||
                        "Your order requires additional approval because it exceeds the applicable budget limit."}
                    </p>

                    <label className="mt-4 flex cursor-pointer items-start gap-3 border border-purple-950/15 bg-[#F8F4FF] p-4 transition-colors hover:border-violet-600">
                      <input
                        type="checkbox"
                        checked={additionalConfirmed}
                        onChange={(e) =>
                          setAdditionalConfirmed(e.target.checked)
                        }
                        className="mt-0.5 h-4 w-4 accent-violet-700"
                      />
                      <span className="text-sm text-[#120722]">
                        I understand and explicitly approve this order amount.
                      </span>
                    </label>
                  </div>
                </div>
              </section>
            </Reveal>
          )}

          {error && (
            <div className="flex items-center gap-2.5 border border-pink-400 bg-pink-50 px-4 py-3 text-sm text-pink-900">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Reveal delay={190}>
            <Magnetic strength={0.12} className="w-full">
              <motion.button
                onClick={handlePlaceOrder}
                whileHover={{ scale: 1.015, y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={PLAYFUL_SPRING}
                disabled={
                  placing ||
                  secondsLeft <= 0 ||
                  (preview.requires_confirmation && !additionalConfirmed)
                }
                className="brand-gradient-hover flex h-13 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {placing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Placing order...
                  </>
                ) : (
                  <span className="tabular-nums">
                    Confirm and place order · ₹{Number(preview.total).toFixed(2)}
                  </span>
                )}
              </motion.button>
            </Magnetic>

            <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-purple-900/45">
              Your order will only be placed after you confirm
            </p>
          </Reveal>
        </div>
      </div>
    </main>
  );
}

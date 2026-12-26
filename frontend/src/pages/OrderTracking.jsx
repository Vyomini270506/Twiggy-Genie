import { useEffect, useRef, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  Package,
  Truck,
  ArrowLeft,
  AlertCircle,
  MapPin,
} from "lucide-react";

import { motion } from "framer-motion";
import { getOrder } from "../services/orderService";
import {
  Reveal,
  InteractiveGlowField,
  fireCelebration,
  PLAYFUL_SPRING,
} from "../components/ScrollEffects";
import { SplitCharHeading, TextScramble } from "../components/TextAnimations";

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

const statusIcons = [Package, CheckCircle2, Clock, Truck, CheckCircle2];

export default function OrderTracking() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  const celebratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    let timer;

    const fetchOrder = async () => {
      try {
        const data = await getOrder(orderId);

        if (!active) return;

        setOrder(data);
        setError("");

        if (data.status === "DELIVERED" && !celebratedRef.current) {
          celebratedRef.current = true;
          fireCelebration();
        }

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
      <main className="flex min-h-[65vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <AlertCircle size={26} className="text-pink-600" />
        <p className="text-sm font-medium text-[#120722]">{error}</p>
        <Link
          to="/restaurants"
          className="text-xs font-semibold uppercase tracking-[0.12em] text-violet-700 hover:text-pink-600"
        >
          Browse restaurants
        </Link>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="skeleton mb-6 h-44" />
        <div className="skeleton mb-6 h-60" />
        <div className="skeleton h-48" />
      </main>
    );
  }

  const currentIndex = statuses.indexOf(order.status);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8F4FF]">
      {/* Dark Status Banner */}
      <section className="bg-grid-dark relative overflow-hidden bg-[#0A0512] py-14 text-white sm:py-16">
        <InteractiveGlowField />

        <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
          <Link
            to="/orders"
            className="mb-8 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-purple-200/70 transition-colors hover:text-pink-300"
          >
            <ArrowLeft size={14} />
            All orders
          </Link>

          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-pink-300">
            <TextScramble text={`Order #${order.order_id}`} />
          </p>
          <h1 className="font-display mt-2 text-5xl font-bold uppercase leading-[0.94] text-white sm:text-6xl">
            <SplitCharHeading
              key={order.status === "DELIVERED" ? "delivered" : "progress"}
              text={
                order.status === "DELIVERED"
                  ? "Order delivered"
                  : "Order in progress"
              }
              hoverColor="#f472b6"
              stagger={0.025}
            />
          </h1>
          <p className="mt-4 font-mono text-xs uppercase tracking-[0.16em] text-purple-200/80">
            {statusLabels[order.status] || order.status}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        {/* Progress Timeline */}
        <Reveal>
          <section className="border border-purple-950/15 bg-white p-6 sm:p-8">
            <h2 className="font-display mb-7 text-2xl font-bold uppercase text-[#120722]">
              Order progress
            </h2>

            <ol className="space-y-6">
              {statuses.map((status, index) => {
                const completed = currentIndex >= index;
                const isCurrent = currentIndex === index;
                const StepIcon = statusIcons[index];

                return (
                  <motion.li
                    key={status}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ ...PLAYFUL_SPRING, delay: index * 0.08 }}
                    className="relative flex items-start gap-5"
                  >
                    {index < statuses.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute left-[19px] top-10 h-6 w-px bg-purple-950/12 overflow-hidden"
                      >
                        <motion.span
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: currentIndex > index ? 1 : 0 }}
                          transition={{ duration: 0.45, delay: index * 0.1 }}
                          className="block h-full w-full origin-top bg-gradient-to-b from-violet-600 to-pink-500"
                        />
                      </span>
                    )}
                    <motion.div
                      animate={
                        isCurrent
                          ? { scale: [1, 1.12, 1], rotate: [0, -4, 4, 0] }
                          : { scale: 1, rotate: 0 }
                      }
                      transition={
                        isCurrent
                          ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
                          : PLAYFUL_SPRING
                      }
                      className={`flex h-10 w-10 shrink-0 items-center justify-center border ${
                        isCurrent
                          ? "brand-gradient border-transparent text-white shadow-[0_0_20px_rgba(236,72,153,0.45)]"
                          : completed
                            ? "border-violet-400 bg-[#F1E9FF] text-violet-700"
                            : "border-purple-950/12 bg-[#F8F4FF] text-purple-300"
                      }`}
                    >
                      <StepIcon size={16} />
                    </motion.div>

                    <div className="pt-2">
                      <p
                        className={`text-sm font-semibold uppercase tracking-[0.04em] ${
                          completed ? "text-[#120722]" : "text-purple-950/30"
                        }`}
                      >
                        {statusLabels[status]}
                      </p>
                      {isCurrent && (
                        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-pink-600">
                          Current status
                        </p>
                      )}
                    </div>
                  </motion.li>
                );
              })}
            </ol>

            {error && (
              <p className="mt-6 border border-pink-400 bg-pink-50 px-4 py-2.5 text-xs text-pink-900">
                Status refresh failed: {error}. Retrying...
              </p>
            )}
          </section>
        </Reveal>

        {/* Order Details */}
        <Reveal delay={70}>
          <section className="border border-purple-950/15 bg-white">
            <div className="border-b border-purple-950/12 px-6 py-4">
              <h2 className="font-display text-2xl font-bold uppercase text-[#120722]">
                Order details
              </h2>
            </div>

            <div className="divide-y divide-purple-950/10 px-6">
              {order.items?.map((item, index) => (
                <div
                  key={`${item.dish_id}-${index}`}
                  className="flex justify-between gap-4 py-4 text-sm"
                >
                  <span className="text-purple-950/75">
                    {item.dish_name}{" "}
                    <span className="font-mono text-xs tabular-nums text-purple-900/40">
                      × {item.quantity}
                    </span>
                  </span>
                  <span className="font-mono font-medium tabular-nums text-[#120722]">
                    ₹
                    {(
                      Number(item.unit_price) * Number(item.quantity)
                    ).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-between bg-[#0A0512] px-6 py-4 text-white">
              <span className="font-mono text-xs uppercase tracking-[0.16em] text-purple-200/75">
                Total
              </span>
              <span className="brand-gradient-text-light font-mono text-xl font-bold tabular-nums">
                ₹{Number(order.total).toFixed(2)}
              </span>
            </div>

            <div className="flex items-start gap-2.5 border-t border-purple-950/12 px-6 py-4 text-sm text-purple-950/70">
              <MapPin size={15} className="mt-0.5 shrink-0 text-violet-700" />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-purple-900/50">
                  Delivery address
                </p>
                <p className="mt-0.5 text-[#120722]">
                  {order.delivery_address}
                </p>
              </div>
            </div>
          </section>
        </Reveal>

        {/* Status History */}
        {order.status_history?.length > 0 && (
          <Reveal delay={130}>
            <section className="border border-purple-950/15 bg-white p-6">
              <h2 className="font-display mb-4 text-2xl font-bold uppercase text-[#120722]">
                Status history
              </h2>

              <div className="divide-y divide-purple-950/10">
                {order.status_history.map((entry, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-4 py-3 text-sm"
                  >
                    <span className="font-medium text-[#120722]">
                      {statusLabels[entry.status] || entry.status}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-purple-900/50">
                      {new Date(entry.changed_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </Reveal>
        )}

        <Link
          to="/restaurants"
          className="brand-gradient-hover flex h-12 w-full items-center justify-center text-xs font-semibold uppercase tracking-[0.14em] text-white"
        >
          Order more food
        </Link>
      </div>
    </main>
  );
}


import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  ArrowRight,
  ShoppingBag,
  AlertCircle,
  CheckCircle2,
  Truck,
  XCircle,
  Clock,
  Users,
} from "lucide-react";
import { motion } from "framer-motion";
import { getOrderHistory } from "../services/orderService";
import { Reveal, PLAYFUL_SPRING } from "../components/ScrollEffects";
import { SplitCharHeading, TextScramble } from "../components/TextAnimations";

const getStatusMeta = (status) => {
  switch (status) {
    case "DELIVERED":
      return {
        label: "Delivered",
        color: "text-emerald-700",
        Icon: CheckCircle2,
      };
    case "CANCELLED":
      return {
        label: "Cancelled",
        color: "text-pink-700",
        Icon: XCircle,
      };
    case "OUT_FOR_DELIVERY":
      return {
        label: "Out for delivery",
        color: "text-violet-700",
        Icon: Truck,
      };
    default:
      return {
        label: status.replaceAll("_", " "),
        color: "text-fuchsia-700",
        Icon: Clock,
      };
  }
};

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

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-8">
        <div className="skeleton mb-8 h-12 w-52" />
        <div className="space-y-4">
          <div className="skeleton h-44" />
          <div className="skeleton h-44" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-[65vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <AlertCircle size={26} className="text-pink-600" />
        <p className="text-sm font-medium text-[#120722]">{error}</p>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8F4FF] px-4 py-12 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <div className="animate-fade-in mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-purple-950/15 pb-6">
          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-violet-700">
              <TextScramble text="Activity Ledger" />
            </p>
            <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] text-[#120722] sm:text-6xl">
              <SplitCharHeading
                text="My Orders"
                hoverColor="#ec4899"
                stagger={0.032}
              />
            </h1>
          </div>

          {orders.length > 0 && (
            <span className="font-mono text-xs uppercase tracking-[0.14em] tabular-nums text-purple-900/55">
              {String(orders.length).padStart(2, "0")}{" "}
              {orders.length === 1 ? "Order" : "Orders"}
            </span>
          )}
        </div>

        {orders.length === 0 ? (
          <Reveal>
            <div className="border border-dashed border-purple-950/25 bg-white px-6 py-20 text-center">
              <ShoppingBag
                size={28}
                className="mx-auto mb-4 text-purple-400"
              />
              <h2 className="font-display text-3xl font-bold uppercase text-[#120722]">
                No orders yet
              </h2>
              <p className="mt-2 text-sm text-purple-950/60">
                Your order history will appear here once you place your first
                meal.
              </p>
              <Link
                to="/restaurants"
                className="brand-gradient-hover mt-7 inline-flex h-11 items-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.12em] text-white"
              >
                Explore Restaurants
                <ArrowRight size={14} />
              </Link>
            </div>
          </Reveal>
        ) : (
          <div className="divide-y divide-purple-950/15 border border-purple-950/15 bg-white">
            {orders.map((order, idx) => {
              const { label, color, Icon } = getStatusMeta(order.status);

              return (
                <Reveal key={order.order_id} delay={(idx % 5) * 65}>
                  <motion.article
                    whileHover={{ x: 5 }}
                    transition={PLAYFUL_SPRING}
                    className="transition-colors hover:bg-[#F8F4FF]/65"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-purple-950/10 px-6 py-5">
                      <div className="flex items-center gap-4">
                        <motion.div
                          whileHover={{ rotate: -10, scale: 1.12 }}
                          transition={PLAYFUL_SPRING}
                          className="flex h-10 w-10 items-center justify-center bg-[#0A0512] text-pink-400"
                        >
                          <Package size={16} />
                        </motion.div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-mono text-sm font-semibold tabular-nums text-[#120722]">
                              ORDER #{order.order_id}
                            </h2>

                            {order.is_group_order && (
                              <span className="inline-flex items-center gap-1 bg-violet-100 px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-wider text-violet-700">
                                <Users size={11} />
                                Group Order
                              </span>
                            )}
                          </div>

                          <p className="font-mono text-[11px] tabular-nums text-purple-900/50">
                            {new Date(order.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] ${color}`}
                      >
                        <Icon size={13} />
                        {label}
                      </span>
                    </div>

                    <div className="space-y-3 px-6 py-5">
                      {order.items.map((item, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between gap-4 text-sm"
                        >
                          <div>
                            <span className="text-purple-950/75">
                              {item.dish_name}{" "}
                              <span className="font-mono text-xs tabular-nums text-purple-900/40">
                                × {item.quantity}
                              </span>
                            </span>

                            {order.is_group_order && item.added_by && (
                              <p className="mt-1 text-[10px] text-violet-600">
                                Added by {item.added_by}
                              </p>
                            )}
                          </div>

                          <span className="font-mono text-sm font-medium tabular-nums text-[#120722]">
                            ₹
                            {(
                              Number(item.unit_price) *
                              Number(item.quantity)
                            ).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-purple-950/10 bg-[#F1E9FF]/45 px-6 py-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-purple-900/55">
                          Total Group Order
                        </p>

                        <p className="font-mono text-lg font-bold tabular-nums text-[#120722]">
                          ₹{Number(order.total).toFixed(2)}
                        </p>

                        {order.is_group_order && (
                          <p className="mt-1 text-xs font-medium text-violet-700">
                            Your contribution: ₹
                            {Number(order.my_contribution || 0).toFixed(2)}
                          </p>
                        )}
                      </div>

                      {!order.is_group_order && (
                        <Link
                          to={`/orders/${order.order_id}`}
                          className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-violet-700 hover:text-pink-600"
                        >
                          <span className="link-underline">View Details</span>
                          <ArrowRight
                            size={14}
                            className="transition-transform group-hover:translate-x-1"
                          />
                        </Link>
                      )}
                    </div>
                  </motion.article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

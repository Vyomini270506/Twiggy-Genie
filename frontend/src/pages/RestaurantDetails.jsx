import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Star,
  Plus,
  Leaf,
  ShoppingCart,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import {
  getRestaurant,
  getRestaurantMenu,
} from "../services/restaurantService";

import { addToCart } from "../services/cartService";
import { isBackendConfigured } from "../services/uiCompatibility";
import {
  Reveal,
  Magnetic,
  InteractiveGlowField,
  fireConfetti,
  PLAYFUL_SPRING,
  BOUNCY_SPRING,
} from "../components/ScrollEffects";
import { SplitCharHeading, TextScramble } from "../components/TextAnimations";

export default function RestaurantDetails() {
  const { restaurantId } = useParams();

  const [restaurant, setRestaurant] = useState(null);
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDetails = async () => {
      if (!isBackendConfigured) {
        setRestaurant(null);
        setDishes([]);
        setError(
          "Backend API is not configured yet. Connect VITE_BACKEND_API_URL to load live menus."
        );
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const [restaurantData, menuData] = await Promise.all([
          getRestaurant(restaurantId),
          getRestaurantMenu(restaurantId),
        ]);

        setRestaurant(restaurantData);

        setDishes(
          (menuData.menu || []).map((dish) => ({
            ...dish,
            is_available: dish.available,
          }))
        );
      } catch (err) {
        if (!err.isConfigError) console.error(err);
        setError(
          err.response?.data?.detail ||
            err.message ||
            "Unable to load restaurant menu."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [restaurantId]);

  const handleAddToCart = async (dish, event) => {
    try {
      setAdding(dish.id);
      setMessage("");
      setError("");

      await addToCart(dish.id, 1);

      fireConfetti(event);
      setMessage(`${dish.name} added to your cart!`);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Could not add item to cart."
      );
    } finally {
      setAdding(null);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 lg:px-10">
        <div className="skeleton mb-6 h-4 w-32" />
        <div className="skeleton mb-10 h-44 w-full" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-36" />
          ))}
        </div>
      </main>
    );
  }

  if (error && !restaurant) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <AlertCircle size={28} className="mb-3 text-pink-600" />
        <p className="text-sm font-medium text-[#120722]">{error}</p>
        <Link
          to="/restaurants"
          className="mt-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-violet-700 hover:text-pink-600"
        >
          <ArrowLeft size={14} />
          Back to restaurants
        </Link>
      </main>
    );
  }

  if (!restaurant) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <p className="font-display text-2xl font-bold uppercase text-[#120722]">
          Restaurant not found
        </p>
        <Link
          to="/restaurants"
          className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-violet-700 hover:text-pink-600"
        >
          Back to restaurants
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8F4FF]">
      {/* Full-bleed dark dossier header */}
      <section className="bg-grid-dark relative overflow-hidden bg-[#0A0512] text-white">
        <InteractiveGlowField />
        <div className="relative mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:px-10">
          <Link
            to="/restaurants"
            className="mb-8 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-purple-200/70 transition-colors hover:text-pink-300"
          >
            <ArrowLeft size={14} />
            Back to restaurants
          </Link>

          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-purple-200/70">
                <span className="text-pink-300">{restaurant.cuisine}</span>
                <span className="mx-2 text-purple-500">·</span>
                <span
                  className={
                    restaurant.is_open ? "text-emerald-400" : "text-pink-400"
                  }
                >
                  {restaurant.is_open ? "Open Now" : "Closed"}
                </span>
                <span className="mx-2 text-purple-500">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums text-white">
                  <Star size={11} className="fill-pink-400 text-pink-400" />
                  {restaurant.rating ?? "N/A"}
                </span>
              </p>

              <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] tracking-tight text-white sm:text-7xl">
                <SplitCharHeading
                  text={restaurant.name || ""}
                  hoverColor="#f472b6"
                  stagger={0.024}
                />
              </h1>

              <p className="mt-4 flex items-center gap-2 text-sm text-purple-100/70">
                <MapPin size={14} className="shrink-0 text-pink-400" />
                <span>{restaurant.address}</span>
              </p>
            </div>

            <Magnetic strength={0.2}>
              <Link
                to="/cart"
                className="brand-gradient-hover inline-flex h-12 shrink-0 items-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.12em] text-white whitespace-nowrap"
              >
                <ShoppingCart size={15} />
                View Cart
              </Link>
            </Magnetic>
          </div>
        </div>
      </section>

      {/* Menu Ledger */}
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:px-10">
        <Reveal>
          <div className="mb-8 flex items-baseline justify-between gap-4 border-b border-purple-950/15 pb-4">
            <h2 className="font-display text-3xl font-bold uppercase text-[#120722] sm:text-4xl">
              <TextScramble text="Our Menu" speed={35} />
            </h2>
            <span className="font-mono text-xs uppercase tracking-[0.14em] tabular-nums text-purple-900/55">
              {String(dishes.length).padStart(2, "0")}{" "}
              {dishes.length === 1 ? "Dish" : "Dishes"}
            </span>
          </div>
        </Reveal>

        <AnimatePresence>
          {message && (
            <motion.div
              key={message}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={PLAYFUL_SPRING}
              className="mb-6 flex items-center gap-2.5 border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
            >
              <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
              <span>{message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={BOUNCY_SPRING}
              className="mb-6 flex items-center gap-2.5 border border-pink-400 bg-pink-50 px-4 py-3 text-sm font-medium text-pink-900"
            >
              <AlertCircle size={16} className="shrink-0 text-pink-600" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {dishes.length === 0 ? (
          <div className="border border-dashed border-purple-950/25 bg-white py-16 text-center">
            <p className="text-sm text-purple-950/60">
              No dishes available right now.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 border-l border-t border-purple-950/15 md:grid-cols-2">
            {dishes.map((dish, idx) => (
              <Reveal
                key={dish.id}
                delay={(idx % 6) * 50}
                className="h-full border-b border-r border-purple-950/15"
              >
                <motion.div
                  whileHover={{ y: -4, scale: 1.01 }}
                  transition={PLAYFUL_SPRING}
                  className="group flex h-full items-stretch justify-between gap-6 bg-[#F8F4FF] p-7 transition-colors duration-200 hover:bg-white"
                >
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-2xl font-bold uppercase tracking-tight text-[#120722] transition-colors group-hover:text-violet-700">
                        {dish.name}
                      </h3>
                      {dish.is_veg && (
                        <span
                          className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-700"
                          title="Vegetarian"
                        >
                          <Leaf size={12} />
                          Veg
                        </span>
                      )}
                    </div>

                    {dish.description && (
                      <p className="mt-2 flex-1 text-sm leading-6 text-purple-950/60">
                        {dish.description}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-3 font-mono text-sm">
                      <span className="font-semibold tabular-nums text-[#120722]">
                        ₹{Number(dish.price).toFixed(2)}
                      </span>
                      {dish.is_jain_friendly && (
                        <>
                          <span className="text-purple-950/25">·</span>
                          <span className="text-[11px] uppercase tracking-[0.12em] text-violet-700">
                            Jain friendly
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end justify-between gap-4">
                    <span
                      className={`font-mono text-[10px] uppercase tracking-[0.14em] ${
                        dish.is_available ? "text-emerald-700" : "text-pink-600"
                      }`}
                    >
                      {dish.is_available ? "Available" : "Sold out"}
                    </span>

                    <motion.button
                      type="button"
                      onClick={(e) => handleAddToCart(dish, e)}
                      whileHover={{ scale: 1.08, y: -2 }}
                      whileTap={{ scale: 0.88 }}
                      transition={PLAYFUL_SPRING}
                      disabled={
                        !dish.is_available ||
                        !restaurant.is_open ||
                        adding === dish.id
                      }
                      className="brand-gradient-hover inline-flex h-10 items-center gap-1.5 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:bg-purple-200 disabled:bg-none disabled:text-purple-900/40 disabled:shadow-none whitespace-nowrap shrink-0"
                    >
                      {adding === dish.id ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          Adding
                        </>
                      ) : (
                        <>
                          <Plus size={14} />
                          Add
                        </>
                      )}
                    </motion.button>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

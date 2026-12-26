import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  MapPin,
  Star,
  ArrowUpRight,
  SlidersHorizontal,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  getRestaurants,
  searchRestaurants,
} from "../services/restaurantService";
import { isBackendConfigured } from "../services/uiCompatibility";
import {
  TiltCard,
  InteractiveGlowField,
  PLAYFUL_SPRING,
  BOUNCY_SPRING,
} from "../components/ScrollEffects";
import { SplitCharHeading, TextScramble } from "../components/TextAnimations";

const getInitials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const cuisines = ["Indian", "Chinese", "Italian", "Mexican", "South Indian"];

export default function Restaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cuisine, setCuisine] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [search, setSearch] = useState("");

  const fetchRestaurants = async () => {
    if (!isBackendConfigured) {
      setRestaurants([]);
      setError(
        "Backend API is not configured yet. Connect VITE_BACKEND_API_URL to load live restaurants."
      );
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data =
        cuisine || onlyOpen
          ? await searchRestaurants({
              cuisine: cuisine || undefined,
              only_open: onlyOpen || undefined,
            })
          : await getRestaurants();

      setRestaurants(Array.isArray(data) ? data : []);
    } catch (err) {
      if (!err.isConfigError) console.error(err);
      setError(
        err.response?.data?.detail ||
          "Could not load restaurants. Check whether the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [cuisine, onlyOpen]);

  const filteredRestaurants = restaurants.filter((restaurant) =>
    restaurant.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8F4FF]">
      {/* Dark Onyx-Plum Editorial Header */}
      <section className="bg-grid-dark relative overflow-hidden bg-[#0A0512] text-white">
        <InteractiveGlowField />
        <div className="relative mx-auto max-w-[1440px] px-4 py-14 sm:px-8 sm:py-20 lg:px-10">
          <div className="animate-fade-in flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-pink-300">
                <TextScramble text="Discover Food" />
              </p>
              <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] tracking-tight text-white sm:text-7xl">
                <SplitCharHeading
                  text="Restaurants"
                  hoverColor="#f472b6"
                  stagger={0.028}
                />{" "}
                <SplitCharHeading
                  text="near you"
                  delay={0.28}
                  stagger={0.028}
                  charClassName="brand-gradient-text-light"
                />
              </h1>
            </div>
            {!loading && !error && (
              <p className="font-mono text-xs uppercase tracking-[0.16em] tabular-nums text-purple-200/70">
                {String(filteredRestaurants.length).padStart(2, "0")}{" "}
                {filteredRestaurants.length === 1 ? "Kitchen" : "Kitchens"}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Hairline Search & Filter Bar */}
      <div className="border-b border-purple-950/15 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-4 sm:px-8 lg:flex-row lg:items-center lg:px-10">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-500"
              size={16}
            />
            <input
              type="text"
              placeholder="Search restaurants by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 w-full border border-purple-950/15 bg-[#F8F4FF]/60 pl-10 pr-4 text-sm text-[#120722] placeholder:text-purple-900/40 transition-colors focus:border-violet-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <SlidersHorizontal
                size={14}
                className="pointer-events-none absolute left-3.5 text-purple-500"
              />
              <select
                value={cuisine}
                onChange={(e) => setCuisine(e.target.value)}
                aria-label="Filter by cuisine"
                className="h-11 appearance-none border border-purple-950/15 bg-white pl-9 pr-9 text-xs font-semibold uppercase tracking-[0.08em] text-[#120722] transition-colors hover:border-violet-600 focus:border-violet-600 focus:outline-none"
              >
                <option value="">All cuisines</option>
                {cuisines.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <motion.button
              type="button"
              onClick={() => setOnlyOpen((prev) => !prev)}
              whileHover={{ scale: 1.05, y: -1 }}
              whileTap={{ scale: 0.92 }}
              transition={PLAYFUL_SPRING}
              aria-pressed={onlyOpen}
              className={`inline-flex h-11 items-center gap-2 border px-5 text-xs font-semibold uppercase tracking-[0.1em] transition-colors whitespace-nowrap shrink-0 ${
                onlyOpen
                  ? "brand-gradient border-transparent text-white shadow-[0_8px_22px_-8px_rgba(236,72,153,0.5)]"
                  : "border-purple-950/15 bg-white text-[#120722] hover:border-violet-600"
              }`}
            >
              Open now
            </motion.button>
          </div>
        </div>
      </div>

      {/* Modular Hairline Restaurant Grid */}
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:px-10">
        {loading ? (
          <div className="grid grid-cols-1 border-l border-t border-purple-950/12 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="border-b border-r border-purple-950/12 bg-white p-8"
              >
                <div className="mb-6 flex justify-between">
                  <div className="skeleton h-10 w-10" />
                  <div className="skeleton h-4 w-14" />
                </div>
                <div className="skeleton h-7 w-2/3" />
                <div className="skeleton mt-3 h-4 w-1/3" />
                <div className="skeleton mt-6 h-4 w-full" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="border border-pink-400 bg-white p-10 text-center">
            <AlertCircle size={24} className="mx-auto mb-3 text-pink-600" />
            <p className="text-sm font-medium text-[#120722]">{error}</p>
            <button
              onClick={fetchRestaurants}
              className="mt-5 inline-flex h-10 items-center gap-2 border border-purple-950/20 px-5 text-xs font-semibold uppercase tracking-[0.1em] text-[#120722] transition-colors hover:border-violet-600"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div className="border border-dashed border-purple-950/25 bg-white px-6 py-20 text-center">
            <Search size={28} className="mx-auto mb-3 text-purple-400" />
            <h2 className="font-display text-2xl font-bold uppercase text-[#120722]">
              No restaurants found
            </h2>
            <p className="mt-2 text-sm text-purple-950/60">
              Try clearing your filters or searching another name.
            </p>
            {(search || cuisine || onlyOpen) && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCuisine("");
                  setOnlyOpen(false);
                }}
                className="brand-gradient-hover mt-6 inline-flex h-10 items-center px-6 text-xs font-semibold uppercase tracking-[0.1em] text-white"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 gap-px border border-purple-950/15 bg-purple-950/15 sm:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {filteredRestaurants.map((restaurant, idx) => (
                <motion.div
                  key={restaurant.id}
                  layout
                  initial={{ opacity: 0, scale: 0.92, y: 24 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ ...PLAYFUL_SPRING, delay: (idx % 6) * 0.04 }}
                  className="h-full"
                >
                  <TiltCard
                    maxTilt={6}
                    glowColor="rgba(168, 85, 247, 0.2)"
                    className="h-full bg-[#F8F4FF] transition-colors duration-200 hover:z-20 hover:bg-white"
                  >
                    <Link
                      to={`/restaurants/${restaurant.id}`}
                      className="group flex h-full flex-col p-8"
                    >
                      <div className="mb-8 flex items-start justify-between gap-3">
                        <motion.div
                          whileHover={{ rotate: -8, scale: 1.15 }}
                          transition={BOUNCY_SPRING}
                          className="font-display flex h-12 w-12 shrink-0 items-center justify-center border border-purple-950/20 bg-white text-lg font-bold uppercase text-[#120722] transition-colors duration-200 group-hover:border-transparent group-hover:bg-[#0A0512] group-hover:text-pink-400"
                        >
                          {getInitials(restaurant.name)}
                        </motion.div>

                        <span
                          className={`font-mono text-[11px] uppercase tracking-[0.14em] ${
                            restaurant.is_open
                              ? "text-emerald-700"
                              : "text-purple-900/40"
                          }`}
                        >
                          {restaurant.is_open ? "Open" : "Closed"}
                        </span>
                      </div>

                      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-violet-700">
                        {restaurant.cuisine}
                        <span className="mx-2 text-purple-950/25">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums text-[#120722]">
                          <Star
                            size={11}
                            className="fill-pink-500 text-pink-500"
                          />
                          {restaurant.rating ?? "N/A"}
                        </span>
                      </p>

                      <h2 className="font-display mt-2 text-3xl font-bold uppercase leading-[0.98] text-[#120722] transition-colors group-hover:text-violet-700">
                        {restaurant.name}
                      </h2>

                      <div className="mt-4 flex flex-1 items-start gap-2 text-sm text-purple-950/60">
                        <MapPin
                          size={14}
                          className="mt-0.5 shrink-0 text-purple-500"
                        />
                        <span className="line-clamp-2">{restaurant.address}</span>
                      </div>

                      <div className="mt-8 flex items-center justify-between border-t border-purple-950/12 pt-5 text-xs font-semibold uppercase tracking-[0.12em]">
                        <span className="link-underline text-[#120722] group-hover:text-violet-700">
                          View Menu
                        </span>
                        <ArrowUpRight
                          size={16}
                          className="text-purple-950/45 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-pink-600"
                        />
                      </div>
                    </Link>
                  </TiltCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </main>
  );
}

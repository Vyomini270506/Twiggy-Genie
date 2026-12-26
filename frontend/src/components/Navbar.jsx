import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ShoppingBag, User, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ScrollProgressBar,
  BOUNCY_SPRING,
  PLAYFUL_SPRING,
  SNAP_SPRING,
  Magnetic,
} from "./ScrollEffects";
const TWIGGY_LOGO_SRC = "/src/assets/images/twiggy_logo_1798274495196.jpg";

const navItems = [
  { to: "/restaurants", label: "Order Food" },
  { to: "/group-orders", label: "Group Orders" },
  { to: "/mcp", label: "MCP" },
  { to: "/genie", label: "Genie AI" },
  { to: "/orders", label: "Orders" },
];

export default function Navbar() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const isDarkHeroRoute =
    location.pathname === "/" ||
    location.pathname.startsWith("/mcp") ||
    location.pathname.startsWith("/restaurants") ||
    location.pathname.startsWith("/group-orders") ||
    location.pathname.startsWith("/group/");

  const useDarkChrome = isDarkHeroRoute;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const headerClasses = useDarkChrome
    ? scrolled
      ? "bg-[#0A0512]/95 border-purple-300/20 text-purple-50 shadow-[0_12px_36px_-18px_rgba(124,58,237,0.5)]"
      : "bg-[#0A0512]/90 border-purple-300/12 text-purple-50"
    : scrolled
      ? "bg-[#F8F4FF]/95 border-purple-950/15 text-[#120722] shadow-[0_12px_32px_-20px_rgba(109,40,217,0.22)]"
      : "bg-[#F8F4FF]/90 border-purple-950/10 text-[#120722]";

  return (
    <header
      className={`sticky top-0 z-50 border-b backdrop-blur-md transition-all duration-200 ${headerClasses}`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-8 lg:px-10">
        {/* Zone 1: Playful spring-bouncing condensed wordmark */}
        <Link
          to="/"
          className="font-display group flex shrink-0 items-center gap-2.5 text-2xl font-extrabold uppercase tracking-[0.08em] whitespace-nowrap"
        >
          <motion.span
            whileHover={{ rotate: 12, scale: 1.16 }}
            whileTap={{ scale: 0.88 }}
            transition={PLAYFUL_SPRING}
            className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden border border-pink-400/40 bg-[#0A0512]"
          >
            {logoFailed ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 2L22 12L12 22L2 12L12 2Z" className="fill-pink-500" />
                <path d="M12 6.5L17.5 12L12 17.5L6.5 12L12 6.5Z" className="fill-[#0A0512]" />
              </svg>
            ) : (
              <img
                src={TWIGGY_LOGO_SRC}
                alt="Twiggy logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-full w-full object-cover"
              />
            )}
          </motion.span>
          <motion.span
            whileHover={{ x: 2 }}
            transition={BOUNCY_SPRING}
            className={useDarkChrome ? "text-white" : "text-[#120722]"}
          >
            Twiggy
          </motion.span>
        </Link>

        {/* Zone 2: Minimal single-line nav links with shared-element sliding underline */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {navItems.map((item) => {
            const isActive =
              item.to === "/restaurants"
                ? location.pathname.startsWith("/restaurants")
                : item.to === "/group-orders"
                  ? location.pathname.startsWith("/group")
                  : location.pathname.startsWith(item.to);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`relative py-1 text-[13px] font-medium tracking-[0.06em] uppercase transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  useDarkChrome
                    ? isActive
                      ? "text-white"
                      : "text-purple-200/65 hover:text-white"
                    : isActive
                      ? "text-[#120722]"
                      : "text-purple-950/55 hover:text-[#120722]"
                }`}
              >
                <motion.span
                  className="inline-block"
                  whileHover={{ y: -2 }}
                  whileTap={{ y: 1, scale: 0.96 }}
                  transition={BOUNCY_SPRING}
                >
                  {item.label}
                </motion.span>
                {isActive && (
                  <motion.span
                    layoutId="twiggy-nav-underline"
                    transition={SNAP_SPRING}
                    className={`absolute inset-x-0 -bottom-[20px] h-[2px] ${
                      useDarkChrome
                        ? "bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400 shadow-[0_0_10px_rgba(236,72,153,0.7)]"
                        : "bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500"
                    }`}
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Zone 3: Playful magnetic action controls */}
        <div className="flex shrink-0 items-center gap-2">
          <Magnetic strength={0.22}>
            <NavLink
              to="/profile"
              aria-label="Profile"
              className={({ isActive }) =>
                `hidden h-9 w-9 items-center justify-center border transition-colors duration-150 sm:flex ${
                  useDarkChrome
                    ? isActive
                      ? "border-pink-400/70 bg-purple-500/20 text-white"
                      : "border-purple-300/20 text-purple-200/75 hover:border-pink-400/60 hover:text-white"
                    : isActive
                      ? "border-violet-600 bg-purple-100 text-[#120722]"
                      : "border-purple-950/15 text-purple-950/65 hover:border-violet-600 hover:text-[#120722]"
                }`
              }
            >
              <motion.span whileHover={{ rotate: 12, scale: 1.1 }} transition={BOUNCY_SPRING}>
                <User size={15} strokeWidth={1.9} />
              </motion.span>
            </NavLink>
          </Magnetic>

          <Magnetic strength={0.22}>
            <Link
              to="/cart"
              className="brand-gradient-hover group inline-flex h-9 items-center gap-2 px-4 text-[12px] font-semibold uppercase tracking-[0.1em] text-white whitespace-nowrap shrink-0"
            >
              <motion.span
                className="inline-flex"
                whileHover={{ rotate: -14, scale: 1.15 }}
                transition={PLAYFUL_SPRING}
              >
                <ShoppingBag size={14} strokeWidth={2} />
              </motion.span>
              <span>Cart</span>
            </Link>
          </Magnetic>

          <motion.button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            whileTap={{ scale: 0.88 }}
            transition={BOUNCY_SPRING}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className={`inline-flex h-9 w-9 items-center justify-center border transition-colors md:hidden ${
              useDarkChrome
                ? "border-purple-300/20 text-purple-100 hover:bg-white/10"
                : "border-purple-950/15 text-[#120722] hover:bg-purple-100/50"
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={mobileOpen ? "close" : "open"}
                initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.16 }}
              >
                {mobileOpen ? <X size={17} /> : <Menu size={17} />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Spring-animated mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={`overflow-hidden border-t md:hidden ${
              useDarkChrome
                ? "border-purple-300/15 bg-[#0A0512]"
                : "border-purple-950/10 bg-[#F8F4FF]"
            }`}
          >
            <div className="flex flex-col divide-y divide-purple-300/15 px-4 py-2">
              {[...navItems, { to: "/profile", label: "Profile" }].map((item, idx) => (
                <motion.div
                  key={item.to}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...PLAYFUL_SPRING, delay: idx * 0.04 }}
                >
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `block py-3 text-sm font-medium uppercase tracking-[0.08em] transition-colors ${
                        useDarkChrome
                          ? isActive
                            ? "text-pink-400"
                            : "text-purple-100/80 hover:text-white"
                          : isActive
                            ? "text-violet-700"
                            : "text-purple-950/75 hover:text-[#120722]"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ScrollProgressBar isDark={useDarkChrome} />
    </header>
  );
}

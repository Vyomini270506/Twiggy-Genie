import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";

const TWIGGY_LOGO_SRC = "/src/assets/images/twiggy_logo_1798274495196.jpg";

const TEASER_FRAMES = [
  {
    src: "/src/assets/images/food_reel_curry_1798274496355.jpg",
    label: "Signature Kitchens",
  },
  {
    src: "/src/assets/images/food_reel_pasta_1798274496261.jpg",
    label: "Hand-Rolled Daily",
  },
  {
    src: "/src/assets/images/food_reel_pizza_1798274496454.jpg",
    label: "Wood-Fired Heat",
  },
  {
    src: "/src/assets/images/food_reel_feast_1798274497778.jpg",
    label: "Shared Table Feasts",
  },
];

// Center-out staggered lift delays for the 5 vertical curtain panels
const CURTAIN_PANELS = [
  { id: 0, delay: 0.14 },
  { id: 1, delay: 0.07 },
  { id: 2, delay: 0.0 },
  { id: 3, delay: 0.07 },
  { id: 4, delay: 0.14 },
];

const INTRO_PHRASES = [
  "Curated kitchens",
  "Wood-fired classics",
  "Shared group tables",
  "Genie AI ready",
];

function FallbackLogoMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-12 w-12" aria-hidden="true">
      <path d="M12 2L22 12L12 22L2 12L12 2Z" className="fill-pink-500" />
      <path d="M12 6.5L17.5 12L12 17.5L6.5 12L12 6.5Z" className="fill-[#0A0512]" />
    </svg>
  );
}

export default function BrandIntro({ onStartReveal, onComplete }) {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState("loading"); // "loading" | "flash" | "curtain"
  const [logoFailed, setLogoFailed] = useState(false);
  const [failedFrames, setFailedFrames] = useState({});
  const finishedRef = useRef(false);
  const revealTriggeredRef = useRef(false);

  // Subtle ambient cursor drift
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const glowX = useSpring(mx, { stiffness: 60, damping: 20 });
  const glowY = useSpring(my, { stiffness: 60, damping: 20 });

  const beginCurtain = useCallback(() => {
    if (revealTriggeredRef.current) return;
    revealTriggeredRef.current = true;
    setPhase("flash");
    onStartReveal?.();

    // Slice horizon beam then lift the 5 staggered curtain columns
    setTimeout(() => {
      setPhase("curtain");
    }, 240);

    // Unmount cleanly after last outer curtain clears
    setTimeout(() => {
      if (!finishedRef.current) {
        finishedRef.current = true;
        onComplete?.();
      }
    }, 1150);
  }, [onStartReveal, onComplete]);

  // Choreographed 000 -> 100 counter timeline
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setProgress(100);
      const t = setTimeout(() => {
        onStartReveal?.();
        onComplete?.();
      }, 280);
      return () => clearTimeout(t);
    }

    const start = performance.now();
    const duration = 2200;
    let rafId;

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth luxury easing: crisp acceleration through the middle, poised pause at 100
      const eased =
        t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2.2) / 2;
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(beginCurtain, 160);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [beginCurtain, onStartReveal, onComplete]);

  // Lock page scroll only while the intro curtain is closed
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const handlePointerMove = (e) => {
    mx.set(((e.clientX / window.innerWidth) - 0.5) * 80);
    my.set(((e.clientY / window.innerHeight) - 0.5) * 60);
  };

  const handleSkip = () => {
    if (revealTriggeredRef.current) return;
    setProgress(100);
    beginCurtain();
  };

  const activeFrameIndex = Math.min(
    TEASER_FRAMES.length - 1,
    Math.floor((progress / 100) * TEASER_FRAMES.length)
  );
  const activeFrame = TEASER_FRAMES[activeFrameIndex];
  const activePhrase = INTRO_PHRASES[activeFrameIndex];
  const isRevealing = phase === "curtain";

  return (
    <div
      onPointerMove={handlePointerMove}
      className={`fixed inset-0 z-[120] overflow-hidden ${
        isRevealing ? "pointer-events-none" : "pointer-events-auto"
      }`}
      aria-label="Twiggy brand intro"
    >
      {/* 5 Staggered Vertical Curtain Panels (center-out lift) */}
      <div className="absolute inset-0 flex">
        {CURTAIN_PANELS.map((panel) => (
          <motion.div
            key={panel.id}
            initial={{ y: "0%" }}
            animate={isRevealing ? { y: "-104%" } : { y: "0%" }}
            transition={{
              duration: 0.78,
              delay: isRevealing ? panel.delay : 0,
              ease: [0.76, 0, 0.24, 1],
            }}
            className="relative h-full flex-1 overflow-hidden border-r border-purple-300/[0.08] bg-[#0A0512] last:border-r-0 will-change-transform"
          >
            {/* Subtle vertical sheen gradient inside each column */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#160A29]/60 via-[#0A0512] to-[#1A0830]/75"
            />
            {/* Glowing pink-violet razor bottom edge as each panel lifts */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: isRevealing ? 1 : 0 }}
              transition={{ duration: 0.18 }}
              className="brand-gradient absolute inset-x-0 bottom-0 h-[3px] shadow-[0_0_24px_rgba(236,72,153,0.95)]"
            />
          </motion.div>
        ))}
      </div>

      {/* Teaser flash-cut food photography layer sitting quietly over curtains */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: phase === "loading" ? 0.34 : 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <AnimatePresence mode="sync">
          <motion.img
            key={activeFrame.src}
            src={activeFrame.src}
            alt=""
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedFrames((prev) => ({ ...prev, [activeFrame.src]: true }))
            }
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{
              opacity: failedFrames[activeFrame.src] ? 0 : 0.85,
              scale: 1.03,
            }}
            exit={{ opacity: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 h-full w-full object-cover mix-blend-luminosity will-change-transform"
          />
        </AnimatePresence>
        {/* Deep purple-violet duotone wash */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#2E1065]/75 via-[#0A0512]/65 to-[#831843]/70" />
        <div className="bg-grid-dark absolute inset-0 opacity-50" />
      </motion.div>

      {/* Interactive mouse-following ambient aura */}
      <motion.div
        aria-hidden="true"
        style={{ x: glowX, y: glowY }}
        animate={{ opacity: phase === "loading" ? 1 : 0 }}
        transition={{ duration: 0.25 }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="h-[380px] w-[620px] rounded-full bg-gradient-to-r from-violet-600/35 via-fuchsia-500/25 to-pink-500/35 blur-[120px]" />
      </motion.div>

      {/* Center horizon laser beam that sweeps across right before curtain lifts */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={
          phase === "flash"
            ? { scaleX: 1, opacity: 1 }
            : phase === "curtain"
              ? { scaleX: 1, opacity: 0, scaleY: 0.4 }
              : { scaleX: 0, opacity: 0 }
        }
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="brand-gradient pointer-events-none absolute inset-x-0 top-1/2 z-30 h-[2px] -translate-y-1/2 origin-center shadow-[0_0_32px_rgba(236,72,153,1)]"
      />

      {/* Foreground Choreography Content */}
      <motion.div
        animate={
          phase === "loading"
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: -28, scale: 1.03 }
        }
        transition={{ duration: 0.38, ease: [0.76, 0, 0.24, 1] }}
        className="relative z-20 flex h-full flex-col justify-between p-6 sm:p-10 lg:p-12"
      >
        {/* Minimal Hairline Corner Frame Brackets */}
        <div className="pointer-events-none fixed inset-5 sm:inset-7" aria-hidden="true">
          <span className="absolute left-0 top-0 h-5 w-5 border-l border-t border-pink-400/50" />
          <span className="absolute right-0 top-0 h-5 w-5 border-r border-t border-purple-300/40" />
          <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-purple-300/40" />
          <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-pink-400/50" />
        </div>

        {/* Top row: Brand wordmark + quiet Skip */}
        <div className="flex items-center justify-between">
          <motion.span
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="font-mono text-[11px] uppercase tracking-[0.26em] text-purple-200/80"
          >
            Twiggy · Food Meets Intelligence
          </motion.span>

          <motion.button
            type="button"
            onClick={handleSkip}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.35 }}
            className="font-mono text-[11px] uppercase tracking-[0.22em] text-purple-200/65 transition-colors hover:text-pink-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-pink-400"
          >
            Skip Intro
          </motion.button>
        </div>

        {/* Centerpiece: Spinning Precision Emblem + Kinetic Title */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-8 flex h-32 w-32 items-center justify-center sm:h-40 sm:w-40">
            {/* Outer counter-rotating technical ring */}
            <motion.svg
              viewBox="0 0 160 160"
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 h-full w-full"
            >
              <circle
                cx="80"
                cy="80"
                r="74"
                fill="none"
                stroke="rgba(236,72,153,0.42)"
                strokeWidth="1"
                strokeDasharray="10 10"
              />
            </motion.svg>

            {/* Progress SVG Arc filling smoothly 0 -> 100 */}
            <svg
              viewBox="0 0 160 160"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full -rotate-90"
            >
              <circle
                cx="80"
                cy="80"
                r="62"
                fill="none"
                stroke="rgba(216,180,254,0.14)"
                strokeWidth="1.5"
              />
              <circle
                cx="80"
                cy="80"
                r="62"
                fill="none"
                stroke="url(#twiggy-intro-arc)"
                strokeWidth="2.2"
                strokeLinecap="square"
                strokeDasharray={2 * Math.PI * 62}
                strokeDashoffset={2 * Math.PI * 62 * (1 - progress / 100)}
              />
              <defs>
                <linearGradient id="twiggy-intro-arc" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#9333ea" />
                  <stop offset="50%" stopColor="#c026d3" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
            </svg>

            {/* Logo frame with diagonal shimmer sweep */}
            <motion.div
              initial={{ opacity: 0, scale: 0.45, rotate: -18 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 20 }}
              className="relative flex h-20 w-20 items-center justify-center overflow-hidden border border-purple-200/35 bg-[#0A0512] shadow-[0_0_50px_rgba(192,38,211,0.5)] sm:h-24 sm:w-24"
            >
              {logoFailed ? (
                <FallbackLogoMark />
              ) : (
                <img
                  src={TWIGGY_LOGO_SRC}
                  alt="Twiggy logo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="h-full w-full object-cover"
                />
              )}
              {/* Sweeping specular highlight */}
              <motion.div
                aria-hidden="true"
                initial={{ x: "-140%" }}
                animate={{ x: "180%" }}
                transition={{
                  duration: 1.05,
                  delay: 0.55,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="pointer-events-none absolute inset-y-0 w-10 -skew-x-24 bg-gradient-to-r from-transparent via-white/45 to-transparent"
              />
            </motion.div>
          </div>

          {/* Monumental clipped wordmark reveal */}
          <div className="overflow-hidden">
            <motion.h1
              initial={{ y: "105%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{ duration: 0.72, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-[clamp(3.6rem,11vw,8.6rem)] font-extrabold uppercase leading-[0.86] tracking-[0.06em] text-white"
            >
              <span className="brand-gradient-text-light">Twiggy</span>
            </motion.h1>
          </div>

          {/* Rotating flash-cut phrase */}
          <div className="mt-4 h-5 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.p
                key={activePhrase}
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                exit={{ y: "-100%", opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="font-mono text-[11px] uppercase tracking-[0.28em] text-pink-300/90 sm:text-xs"
              >
                {activePhrase}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom row: Giant G-Shock style Display Counter + Hairline Progress Track */}
        <div className="flex items-end justify-between gap-6">
          <div className="hidden max-w-xs sm:block">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-purple-300/55">
              Now Entering
            </p>
            <p className="mt-1 font-display text-lg font-bold uppercase tracking-[0.1em] text-purple-100">
              {activeFrame.label}
            </p>
          </div>

          <div className="flex flex-1 flex-col items-end gap-2 sm:flex-none sm:w-80">
            <div className="flex w-full items-baseline justify-between gap-4">
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-purple-300/55">
                Loading
              </span>
              <span className="font-display text-6xl font-bold leading-none tabular-nums text-white sm:text-7xl">
                {String(progress).padStart(3, "0")}
                <span className="ml-0.5 text-2xl text-pink-400">%</span>
              </span>
            </div>

            <div className="relative h-[2px] w-full overflow-hidden bg-white/12">
              <motion.div
                className="brand-gradient h-full origin-left shadow-[0_0_16px_rgba(236,72,153,0.9)]"
                style={{ scaleX: progress / 100 }}
              />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

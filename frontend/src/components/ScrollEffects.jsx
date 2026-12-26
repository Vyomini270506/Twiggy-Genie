import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";
import confetti from "canvas-confetti";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useVelocity,
  useMotionValue,
  useAnimationFrame,
  AnimatePresence,
} from "framer-motion";
import { ArrowUp } from "lucide-react";

/**
 * Shared spring physics presets for a snappy, bouncy, playful feel
 * paired with crisp Onyx-inspired purple/violet/pink geometry.
 */
export const BOUNCY_SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 18,
  mass: 0.78,
};

export const PLAYFUL_SPRING = {
  type: "spring",
  stiffness: 320,
  damping: 14,
  mass: 0.9,
};

export const SNAP_SPRING = {
  type: "spring",
  stiffness: 520,
  damping: 26,
  mass: 0.7,
};

export const GENTLE_SPRING = {
  type: "spring",
  stiffness: 200,
  damping: 22,
};

/**
 * Purple / Violet / Pink confetti burst helpers powered by canvas-confetti.
 */
const BRAND_COLORS = ["#7C3AED", "#9333EA", "#C026D3", "#EC4899", "#F472B6", "#EDE9FE"];

export function fireConfetti(eventOrOrigin) {
  try {
    let origin = { x: 0.5, y: 0.6 };
    if (eventOrOrigin?.clientX !== undefined && eventOrOrigin?.clientY !== undefined) {
      origin = {
        x: eventOrOrigin.clientX / window.innerWidth,
        y: eventOrOrigin.clientY / window.innerHeight,
      };
    } else if (eventOrOrigin?.x !== undefined && eventOrOrigin?.y !== undefined) {
      origin = eventOrOrigin;
    }

    confetti({
      particleCount: 38,
      spread: 68,
      startVelocity: 32,
      gravity: 0.95,
      scalar: 0.9,
      ticks: 140,
      origin,
      colors: BRAND_COLORS,
      disableForReducedMotion: true,
    });
  } catch {
    // Gracefully skip if canvas is unavailable
  }
}

export function fireCelebration() {
  try {
    const end = Date.now() + 900;
    const frame = () => {
      confetti({
        particleCount: 6,
        angle: 60,
        spread: 65,
        origin: { x: 0, y: 0.65 },
        colors: BRAND_COLORS,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 6,
        angle: 120,
        spread: 65,
        origin: { x: 1, y: 0.65 },
        colors: BRAND_COLORS,
        disableForReducedMotion: true,
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  } catch {
    // Gracefully skip if canvas is unavailable
  }
}

/**
 * Lenis smooth momentum scrolling controller.
 */
let activeLenis = null;

export function scrollToPosition(target, options = {}) {
  if (activeLenis) {
    activeLenis.scrollTo(target, { duration: 1.05, ...options });
  } else if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: "smooth" });
  } else if (typeof target === "string") {
    document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
  }
}

export function SmoothScrollProvider({ children }) {
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
      prevent: (node) =>
        Boolean(node.closest?.("[data-lenis-prevent], .overflow-y-auto")),
    });

    activeLenis = lenis;
    let rafId;

    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      if (activeLenis === lenis) activeLenis = null;
    };
  }, []);

  return children;
}

/**
 * Resets scroll position smoothly when switching between pages.
 */
export function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (activeLenis) {
      activeLenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [pathname]);

  return null;
}

/**
 * Spring-smoothed Framer Motion horizontal scroll progress indicator.
 */
export function ScrollProgressBar({ isDark = false }) {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[3px] overflow-hidden ${
        isDark ? "bg-white/[0.05]" : "bg-purple-200/50"
      }`}
    >
      <motion.div
        className="brand-gradient h-full origin-left shadow-[0_0_12px_rgba(236,72,153,0.65)]"
        style={{ scaleX: smoothProgress }}
      />
    </div>
  );
}

/**
 * Floating bouncy scroll-to-top button that pops in after scrolling down.
 */
export function ScrollToTopButton() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 360);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          onClick={() => scrollToPosition(0)}
          aria-label="Back to top"
          initial={{ opacity: 0, scale: 0.4, y: 24, rotate: -15 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.4, y: 24, rotate: 15 }}
          whileHover={{ scale: 1.12, y: -4, rotate: -6 }}
          whileTap={{ scale: 0.9, y: 1 }}
          transition={PLAYFUL_SPRING}
          className="brand-gradient fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center border border-white/25 text-white shadow-[0_14px_32px_-8px_rgba(147,51,234,0.6)]"
        >
          <ArrowUp size={18} strokeWidth={2.4} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/**
 * Bouncy Framer Motion scroll-reveal wrapper replacing static CSS reveals.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
  bounce = true,
  threshold = 0.08,
}) {
  const initialOffset =
    direction === "left"
      ? { x: -34, y: 0, rotate: -0.8 }
      : direction === "right"
        ? { x: 34, y: 0, rotate: 0.8 }
        : direction === "scale"
          ? { x: 0, y: 18, scale: 0.93, rotate: 0 }
          : { x: 0, y: 30, rotate: 0 };

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, ...initialOffset }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
      viewport={{ once: true, amount: Math.min(0.25, Math.max(0.05, threshold)) }}
      transition={{
        ...(bounce ? PLAYFUL_SPRING : GENTLE_SPRING),
        delay: delay / 1000,
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered children reveal group for grids and lists.
 */
export function StaggerGroup({ children, className = "", stagger = 0.06 }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = "" }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 24, scale: 0.96 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: PLAYFUL_SPRING,
        },
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll-driven parallax container using Framer Motion useScroll + useTransform.
 */
export function ParallaxLayer({
  children,
  className = "",
  speed = -40,
  rotate = 0,
}) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
  });

  const y = useTransform(smoothProgress, [0, 1], [-speed, speed]);
  const r = useTransform(smoothProgress, [0, 1], [-rotate, rotate]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y, rotate: r }} className="h-full w-full">
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Scroll-velocity-reactive infinite marquee that accelerates & playfully skews as you scroll!
 */
export function VelocityMarquee({
  items = [],
  baseSpeed = 52,
  className = "",
  reverse = false,
}) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 40,
    stiffness: 350,
  });
  const velocityFactor = useTransform(smoothVelocity, [-2000, 0, 2000], [-3.2, 0, 3.2], {
    clamp: true,
  });
  const skewX = useTransform(smoothVelocity, [-1800, 0, 1800], [-5, 0, 5], {
    clamp: true,
  });

  const [hovered, setHovered] = useState(false);
  const x = useTransform(baseX, (v) => `${v}%`);
  const dirRef = useRef(reverse ? 1 : -1);

  useAnimationFrame((_, delta) => {
    if (hovered) return;
    const speedFactor = 1 + Math.abs(velocityFactor.get());
    if (velocityFactor.get() > 0.15) dirRef.current = reverse ? 1 : -1;
    else if (velocityFactor.get() < -0.15) dirRef.current = reverse ? -1 : 1;

    let moveBy = dirRef.current * (baseSpeed / 1000) * speedFactor * (delta / 16.666);
    let next = baseX.get() + moveBy;
    if (next <= -50) next += 50;
    if (next >= 0) next -= 50;
    baseX.set(next);
  });

  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div
      className={`overflow-hidden select-none ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-hidden="true"
    >
      <motion.div
        style={{ x, skewX }}
        className="flex w-max items-center will-change-transform"
      >
        {repeated.map((term, i) => (
          <motion.span
            key={i}
            whileHover={{ scale: 1.12, y: -2 }}
            transition={BOUNCY_SPRING}
            className="font-display mx-8 inline-flex items-center gap-8 text-lg font-bold uppercase tracking-[0.16em] whitespace-nowrap cursor-default"
          >
            <span>{term}</span>
            <motion.span
              animate={{ rotate: [45, 135, 45] }}
              transition={{ duration: 4, repeat: Infinity, delay: (i % 5) * 0.4, ease: "easeInOut" }}
              className="inline-block h-2 w-2 bg-white/85"
            />
          </motion.span>
        ))}
      </motion.div>
    </div>
  );
}

/**
 * Interactive 3D tilt + spotlight glow card with playful spring snapback.
 */
export function TiltCard({
  children,
  className = "",
  maxTilt = 6,
  glowColor = "rgba(236, 72, 153, 0.16)",
}) {
  const ref = useRef(null);
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const scale = useMotionValue(1);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const springRX = useSpring(rotateX, { stiffness: 300, damping: 18 });
  const springRY = useSpring(rotateY, { stiffness: 300, damping: 18 });
  const springScale = useSpring(scale, BOUNCY_SPRING);

  const handleMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rotateX.set((0.5 - py) * maxTilt * 2);
    rotateY.set((px - 0.5) * maxTilt * 2);
    scale.set(1.018);
    setSpot({ x: px * 100, y: py * 100, active: true });
  };

  const handleLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    scale.set(1);
    setSpot((s) => ({ ...s, active: false }));
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        rotateX: springRX,
        rotateY: springRY,
        scale: springScale,
        transformPerspective: 900,
        transformStyle: "preserve-3d",
      }}
      className={`relative will-change-transform ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, ${glowColor}, transparent 68%)`,
        }}
      />
      {children}
    </motion.div>
  );
}

/**
 * Playful magnetic hover wrapper that pulls buttons/controls gently toward the pointer.
 */
export function Magnetic({ children, strength = 0.24, className = "" }) {
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 360, damping: 16 });
  const sy = useSpring(y, { stiffness: 360, damping: 16 });

  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    x.set((e.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((e.clientY - (rect.top + rect.height / 2)) * strength);
  };

  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ x: sx, y: sy }}
      whileTap={{ scale: 0.94 }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Interactive mouse-following ambient aura for hero sections.
 */
export function InteractiveGlowField() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 55, damping: 22 });
  const sy = useSpring(my, { stiffness: 55, damping: 22 });

  useEffect(() => {
    const handleMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 90;
      const ny = (e.clientY / window.innerHeight - 0.5) * 70;
      mx.set(nx);
      my.set(ny);
    };
    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleMove);
  }, [mx, my]);

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: sx, y: sy }}
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      <div className="animate-float-slow h-[460px] w-[780px] rounded-full bg-gradient-to-r from-violet-600/40 via-fuchsia-500/28 to-pink-500/38 blur-[120px]" />
    </motion.div>
  );
}

/**
 * Bouncy route transition wrapper.
 */
export function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll-linked scale wrapper for dramatic editorial band entrances.
 */
export function ScrollScaleBand({ children, className = "" }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 160, damping: 24 });
  const scale = useTransform(smooth, [0, 1], [0.95, 1]);
  const opacity = useTransform(smooth, [0, 0.5], [0.65, 1]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ scale, opacity }}>{children}</motion.div>
    </div>
  );
}

/**
 * Lightweight scroll parallax hook returning vertical offset in px.
 */
export function useScrollOffset(factor = 0.15) {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    let rafId = null;

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        setOffset(window.scrollY * factor);
        rafId = null;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [factor]);

  return offset;
}

import { useEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
} from "framer-motion";
import { PLAYFUL_SPRING, BOUNCY_SPRING } from "./ScrollEffects";

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/+";

/**
 * Splits a heading into individual characters that pop in with spring bounce
 * and playfully ripple/jump/tilt as the cursor sweeps across each letter.
 */
export function SplitCharHeading({
  text,
  className = "",
  charClassName = "",
  delay = 0,
  stagger = 0.028,
  hoverColor,
  triggerOnView = false,
}) {
  const words = text.split(" ");
  let globalIndex = 0;

  return (
    <span className={`inline-block ${className}`} aria-label={text}>
      {words.map((word, wordIdx) => (
        <span
          key={`${word}-${wordIdx}`}
          className="mr-[0.22em] inline-block whitespace-nowrap last:mr-0"
          aria-hidden="true"
        >
          {word.split("").map((char) => {
            const idx = globalIndex++;
            const tilt = idx % 2 === 0 ? -8 : 8;

            const motionProps = triggerOnView
              ? {
                  initial: { opacity: 0, y: 28, rotate: idx % 2 === 0 ? -12 : 12, scale: 0.7 },
                  whileInView: { opacity: 1, y: 0, rotate: 0, scale: 1 },
                  viewport: { once: true, amount: 0.2 },
                }
              : {
                  initial: { opacity: 0, y: 34, rotate: idx % 2 === 0 ? -14 : 14, scale: 0.65 },
                  animate: { opacity: 1, y: 0, rotate: 0, scale: 1 },
                };

            return (
              <motion.span
                key={idx}
                {...motionProps}
                whileHover={{
                  y: -10,
                  scale: 1.2,
                  rotate: tilt,
                  ...(hoverColor ? { color: hoverColor } : {}),
                }}
                transition={{
                  ...PLAYFUL_SPRING,
                  delay: triggerOnView ? delay + idx * stagger : delay + idx * stagger,
                }}
                className={`inline-block cursor-default will-change-transform ${charClassName}`}
              >
                {char}
              </motion.span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

/**
 * Editorial scramble-decode text animation that cycles characters into place
 * on mount and replays playfully when hovered.
 */
export function TextScramble({
  text,
  className = "",
  speed = 28,
  scrambleOnHover = true,
}) {
  const [display, setDisplay] = useState(text);
  const frameRef = useRef(null);

  const runScramble = () => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setDisplay(text);
      return;
    }

    if (frameRef.current) clearInterval(frameRef.current);
    let iteration = 0;

    frameRef.current = setInterval(() => {
      setDisplay(
        text
          .split("")
          .map((char, index) => {
            if (char === " " || char === "·") return char;
            if (index < iteration) return text[index];
            return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
          })
          .join("")
      );

      if (iteration >= text.length) {
        clearInterval(frameRef.current);
        frameRef.current = null;
        setDisplay(text);
      }

      iteration += 0.55;
    }, speed);
  };

  useEffect(() => {
    runScramble();
    return () => {
      if (frameRef.current) clearInterval(frameRef.current);
    };
  }, [text]);

  return (
    <span
      className={className}
      onMouseEnter={scrambleOnHover ? runScramble : undefined}
      aria-label={text}
    >
      <span aria-hidden="true">{display}</span>
    </span>
  );
}

/**
 * Bouncy vertical word flipper cycling through playful phrases.
 */
export function RotatingWords({
  words = [],
  interval = 2600,
  className = "",
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length <= 1) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, interval);
    return () => clearInterval(id);
  }, [words.length, interval]);

  if (!words.length) return null;

  return (
    <span className={`relative inline-block overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[index]}
          initial={{ y: "85%", opacity: 0, rotateX: -55, scale: 0.92 }}
          animate={{ y: "0%", opacity: 1, rotateX: 0, scale: 1 }}
          exit={{ y: "-85%", opacity: 0, rotateX: 55, scale: 0.92 }}
          transition={PLAYFUL_SPRING}
          className="inline-block will-change-transform"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Smooth typewriter text reveal with a blinking pink-violet editorial cursor.
 */
export function KineticTypewriter({
  text,
  speed = 24,
  startDelay = 120,
  className = "",
  cursorClassName = "bg-pink-400",
  hideCursorWhenDone = false,
}) {
  const [shown, setShown] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setShown(text);
      setDone(true);
      return;
    }

    setShown("");
    setDone(false);
    let idx = 0;
    let intervalId;

    const timeoutId = setTimeout(() => {
      intervalId = setInterval(() => {
        idx += 1;
        setShown(text.slice(0, idx));
        if (idx >= text.length) {
          clearInterval(intervalId);
          setDone(true);
        }
      }, speed);
    }, startDelay);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [text, speed, startDelay]);

  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{shown}</span>
      {(!done || !hideCursorWhenDone) && (
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [1, 1, 0, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
          className={`ml-0.5 inline-block h-[1.05em] w-[2px] align-[-0.14em] ${cursorClassName}`}
        />
      )}
    </span>
  );
}

/**
 * Scroll-linked word-by-word illumination reveal: each word wakes up from
 * soft translucent plum to crisp full ink with a subtle upward bounce as you scroll!
 */
function ScrollWord({ children, progress, range, highlightColor }) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  const y = useTransform(progress, range, [10, 0]);
  const scale = useTransform(progress, range, [0.96, 1]);

  return (
    <motion.span
      style={{ opacity, y, scale }}
      whileHover={{ y: -4, scale: 1.06, ...(highlightColor ? { color: highlightColor } : {}) }}
      transition={BOUNCY_SPRING}
      className="mr-[0.26em] inline-block cursor-default will-change-transform"
    >
      {children}
    </motion.span>
  );
}

export function ScrollTextReveal({
  text,
  className = "",
  highlightColor = "#ec4899",
}) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 88%", "end 45%"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
  });

  const words = text.split(" ");

  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((word, idx) => {
        const start = idx / words.length;
        const end = Math.min(1, start + 1.35 / words.length);
        return (
          <ScrollWord
            key={`${word}-${idx}`}
            progress={smooth}
            range={[start, end]}
            highlightColor={highlightColor}
          >
            {word}
          </ScrollWord>
        );
      })}
    </p>
  );
}

/**
 * Masked line-by-line upward bounce reveal for editorial display lines.
 */
export function MaskedLineReveal({
  children,
  className = "",
  delay = 0,
  triggerOnView = true,
}) {
  const animProps = triggerOnView
    ? {
        initial: { y: "105%", opacity: 0, skewY: 3 },
        whileInView: { y: "0%", opacity: 1, skewY: 0 },
        viewport: { once: true, amount: 0.25 },
      }
    : {
        initial: { y: "105%", opacity: 0, skewY: 3 },
        animate: { y: "0%", opacity: 1, skewY: 0 },
      };

  return (
    <span className={`block overflow-hidden ${className}`}>
      <motion.span
        {...animProps}
        transition={{ ...PLAYFUL_SPRING, delay }}
        className="block will-change-transform"
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Playful elastic tracking-expand label for hover affordances.
 */
export function ElasticText({ children, className = "" }) {
  return (
    <motion.span
      whileHover={{ letterSpacing: "0.08em", y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={BOUNCY_SPRING}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.span>
  );
}

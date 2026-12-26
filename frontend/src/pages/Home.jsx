import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import {
  ShoppingBag,
  Workflow,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  Users,
  Package,
  User,
  ChevronDown,
} from "lucide-react";
import {
  Reveal,
  TiltCard,
  Magnetic,
  VelocityMarquee,
  InteractiveGlowField,
  ScrollScaleBand,
  scrollToPosition,
  PLAYFUL_SPRING,
  BOUNCY_SPRING,
} from "../components/ScrollEffects";
import {
  SplitCharHeading,
  TextScramble,
  RotatingWords,
  KineticTypewriter,
  ScrollTextReveal,
  MaskedLineReveal,
  ElasticText,
} from "../components/TextAnimations";

const experiences = [
  {
    index: "01",
    meta: "Marketplace · Live Tracking",
    title: "Normal Ordering",
    description:
      "Explore curated restaurants, inspect dietary filters and allergen details, and order with transparent checkout.",
    icon: ShoppingBag,
    path: "/restaurants",
    label: "Explore Restaurants",
    spec: (
      <div className="space-y-2 border-t border-purple-950/12 pt-4 font-mono text-[11px]">
        <div className="flex justify-between">
          <span className="text-purple-950/60">Menus &amp; pricing</span>
          <span className="text-[#120722]">Live API</span>
        </div>
        <div className="flex justify-between">
          <span className="text-purple-950/60">Dietary filters</span>
          <span className="text-[#120722]">Veg · Jain · Open</span>
        </div>
      </div>
    ),
  },
  {
    index: "02",
    meta: "Streamable HTTP · OAuth 2.0",
    title: "MCP Playground",
    description:
      "Connect Twiggy's remote Model Context Protocol server to Claude, ChatGPT, or Cursor and order in plain language.",
    icon: Workflow,
    path: "/mcp",
    label: "Explore MCP",
    spec: (
      <div className="border-t border-purple-950/12 pt-4">
        <div className="truncate bg-[#0A0512] px-3 py-2 font-mono text-[11px] text-pink-300">
          twiggy-mcp-server.onrender.com/mcp
        </div>
      </div>
    ),
  },
  {
    index: "03",
    meta: "Conversational Agent · Personalized",
    title: "Genie AI",
    description:
      "Tell Genie what you're craving. Filter by Jain preferences, spice level, peanuts, delivery window, and budget.",
    icon: Sparkles,
    path: "/genie",
    label: "Talk to Genie",
    spec: (
      <div className="border-t border-purple-950/12 pt-4">
        <div className="border border-violet-300/60 bg-white px-3 py-2 font-mono text-[11px] text-violet-900">
          &ldquo;Spicy veg under ₹300&rdquo;
        </div>
      </div>
    ),
  },
];

const shortcuts = [
  {
    index: "01",
    title: "Group Orders",
    description: "One shared cart, live chat, host-led confirmation.",
    to: "/group-orders",
    icon: Users,
  },
  {
    index: "02",
    title: "My Orders",
    description: "Review receipts and follow active delivery milestones.",
    to: "/orders",
    icon: Package,
  },
  {
    index: "03",
    title: "Profile & Preferences",
    description: "Diet, allergens, budget limit, and default address.",
    to: "/profile",
    icon: User,
  },
];

const marqueeTerms = [
  "Curated Kitchens",
  "Group Dining",
  "Genie AI Assistant",
  "MCP Protocol",
  "Live Order Tracking",
  "Dietary Precision",
  "Instant Checkout",
];

const subMarqueeTerms = [
  "Purple Violet Pink",
  "Zero Friction Ordering",
  "Shared Carts",
  "OAuth 2.0 MCP",
  "Fresh Menus",
  "Real-Time Updates",
];

const heroRotatingWords = [
  "intelligence.",
  "cravings.",
  "harmony.",
  "delight.",
  "precision.",
];

export default function Home() {
  const heroRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const smoothHeroScroll = useSpring(heroScroll, {
    stiffness: 180,
    damping: 26,
  });

  const headlineY = useTransform(smoothHeroScroll, [0, 1], [0, -68]);
  const headlineScale = useTransform(smoothHeroScroll, [0, 1], [1, 0.94]);
  const headlineOpacity = useTransform(smoothHeroScroll, [0, 0.9], [1, 0.25]);
  const orbY = useTransform(smoothHeroScroll, [0, 1], [0, 110]);
  const footerRef = useRef(null);
  const { scrollYProgress: footerScroll } = useScroll({
    target: footerRef,
    offset: ["start end", "end end"],
  });
  const footerWordY = useTransform(
    useSpring(footerScroll, { stiffness: 160, damping: 24 }),
    [0, 1],
    [48, 0]
  );

  return (
    <main className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-[#0A0512]">
      {/* 1. MONUMENTAL FULL-BLEED DARK HERO WITH PARALLAX + INTERACTIVE MOUSE GLOW */}
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-[#0A0512] text-white"
      >
        <div
          className="bg-grid-dark pointer-events-none absolute inset-0 opacity-80 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]"
          aria-hidden="true"
        />

        {/* Interactive mouse-following ambient aura */}
        <motion.div
          style={{ y: orbY }}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <InteractiveGlowField />
        </motion.div>

        {/* Secondary floating parallax accent */}
        <motion.div
          aria-hidden="true"
          style={{ y: useTransform(smoothHeroScroll, [0, 1], [0, -90]) }}
          className="pointer-events-none absolute -bottom-24 right-[6%]"
        >
          <div className="animate-float-reverse h-72 w-72 rounded-full bg-pink-600/28 blur-[95px]" />
        </motion.div>

        <div className="relative mx-auto flex min-h-[82vh] max-w-[1440px] flex-col justify-between px-4 pb-12 pt-16 sm:px-8 sm:pt-24 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={PLAYFUL_SPRING}
            className="flex items-center justify-between border-b border-purple-300/15 pb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-purple-200/70"
          >
            <TextScramble text="Your Food, Your Way" className="cursor-default" />
            <TextScramble
              text="Ordering · Group · MCP · AI"
              className="hidden cursor-default sm:inline"
              speed={32}
            />
          </motion.div>

          <motion.div
            style={{ y: headlineY, scale: headlineScale, opacity: headlineOpacity }}
            className="my-14 max-w-5xl sm:my-20 will-change-transform"
          >
            <h1 className="font-display text-balance text-[clamp(3.25rem,8.8vw,7.6rem)] font-bold uppercase leading-[0.94] tracking-[-0.02em] text-white">
              <span className="block">
                <SplitCharHeading
                  text="Welcome to"
                  hoverColor="#f472b6"
                  stagger={0.03}
                />
              </span>
              <span className="block">
                <SplitCharHeading
                  text="Twiggy"
                  delay={0.34}
                  stagger={0.032}
                  charClassName="brand-gradient-text-light"
                />{" "}
                <RotatingWords
                  words={heroRotatingWords}
                  interval={2400}
                  className="brand-gradient-text-light"
                />
              </span>
            </h1>

            <motion.div
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...PLAYFUL_SPRING, delay: 0.5 }}
              className="mt-10 flex flex-col justify-between gap-8 border-t border-purple-300/15 pt-8 md:flex-row md:items-end"
            >
              <p className="max-w-lg text-sm leading-7 text-purple-100/78 sm:text-base">
                <KineticTypewriter
                  text="Order traditionally, explore AI-powered commerce through MCP, or let your personal food agent Genie handle everything."
                  speed={16}
                  startDelay={480}
                  cursorClassName="bg-pink-400"
                />
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Magnetic strength={0.22}>
                  <Link
                    to="/restaurants"
                    className="brand-gradient-hover group inline-flex h-12 items-center gap-2.5 px-7 text-xs font-semibold uppercase tracking-[0.12em] text-white"
                  >
                    Explore Restaurants
                    <motion.span
                      className="inline-flex"
                      initial={{ x: 0 }}
                      whileHover={{ x: 4 }}
                      transition={BOUNCY_SPRING}
                    >
                      <ArrowRight
                        size={15}
                        className="transition-transform duration-150 group-hover:translate-x-1"
                      />
                    </motion.span>
                  </Link>
                </Magnetic>

                <Magnetic strength={0.22}>
                  <Link
                    to="/genie"
                    className="group inline-flex h-12 items-center gap-2 border border-purple-300/35 bg-white/[0.03] px-7 text-xs font-semibold uppercase tracking-[0.12em] text-purple-100 transition-colors hover:border-pink-400 hover:bg-pink-500/10 hover:text-white"
                  >
                    <motion.span
                      className="inline-flex"
                      animate={{ rotate: [0, 14, -10, 0] }}
                      transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <Sparkles size={14} className="text-pink-400" />
                    </motion.span>
                    Talk to Genie
                  </Link>
                </Magnetic>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.65, duration: 0.4 }}
            className="flex items-center justify-between"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-purple-300/55">
              Scroll to explore
            </span>
            <motion.button
              type="button"
              onClick={() => scrollToPosition("#experiences")}
              aria-label="Scroll to experiences"
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              whileHover={{ scale: 1.18, rotate: 6 }}
              whileTap={{ scale: 0.88 }}
              className="inline-flex h-11 w-11 items-center justify-center border border-purple-300/30 text-purple-200 transition-colors hover:border-pink-400 hover:bg-pink-500/15 hover:text-white"
            >
              <ChevronDown size={18} />
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* 2. DUAL SCROLL-VELOCITY-REACTIVE MARQUEE RIBBONS */}
      <div className="border-y border-purple-300/20">
        <VelocityMarquee
          items={marqueeTerms}
          baseSpeed={22}
          className="brand-gradient py-3.5 text-white"
        />
        <VelocityMarquee
          items={subMarqueeTerms}
          baseSpeed={16}
          reverse
          className="bg-[#140B24] py-2.5 text-purple-200/80 border-t border-purple-300/15"
        />
      </div>

      {/* 2B. SCROLL-LINKED WORD-BY-WORD ILLUMINATION STATEMENT */}
      <section className="border-b border-purple-950/12 bg-white py-20 text-[#120722] sm:py-28">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8 lg:px-10">
          <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.2em] text-violet-700">
            <TextScramble text="Why Twiggy" />
          </p>
          <ScrollTextReveal
            text="Crafted for late-night cravings, chaotic group tables, and AI-powered ordering — every bite moves at the speed of thought."
            highlightColor="#ec4899"
            className="font-display text-balance text-4xl font-bold uppercase leading-[1.02] tracking-tight text-[#120722] sm:text-6xl lg:text-7xl"
          />
        </div>
      </section>

      {/* 3. ORCHID-PAPER 3-COLUMN INTERACTIVE 3D TILT EXPERIENCE GRID */}
      <section
        id="experiences"
        className="bg-[#F8F4FF] py-20 text-[#120722] sm:py-28"
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-10">
          <Reveal direction="up">
            <div className="mb-14 flex flex-col justify-between gap-6 border-b border-purple-950/15 pb-8 md:flex-row md:items-end">
              <div>
                <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-violet-700">
                  <TextScramble text="The Twiggy Index" />
                </p>
                <h2 className="font-display text-4xl font-bold uppercase leading-[0.96] tracking-tight text-[#120722] sm:text-6xl">
                  <MaskedLineReveal>
                    <SplitCharHeading
                      text="Three ways to order"
                      hoverColor="#9333ea"
                      triggerOnView
                      stagger={0.024}
                    />
                  </MaskedLineReveal>
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-purple-950/65">
                Designed for speed and precision—whether you browse manually,
                coordinate a table, or order through an AI assistant.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-px border border-purple-950/15 bg-purple-950/15 md:grid-cols-3">
            {experiences.map((experience, idx) => {
              const Icon = experience.icon;

              return (
                <Reveal
                  key={experience.title}
                  delay={idx * 100}
                  direction="scale"
                  className="h-full"
                >
                  <TiltCard
                    maxTilt={7}
                    glowColor="rgba(168, 85, 247, 0.2)"
                    className="h-full bg-[#F8F4FF] transition-colors duration-200 hover:z-20 hover:bg-white"
                  >
                    <Link
                      to={experience.path}
                      className="group flex h-full flex-col justify-between p-8 sm:p-10"
                    >
                      <div>
                        <div className="mb-10 flex items-start justify-between">
                          <span className="font-mono text-xs tabular-nums text-violet-700">
                            {experience.index}
                          </span>
                          <motion.div
                            whileHover={{ rotate: 16, scale: 1.25 }}
                            transition={PLAYFUL_SPRING}
                            className="inline-flex"
                          >
                            <Icon
                              size={24}
                              strokeWidth={1.7}
                              className="text-purple-950/50 transition-colors duration-200 group-hover:text-pink-600"
                            />
                          </motion.div>
                        </div>

                        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-purple-900/50">
                          {experience.meta}
                        </p>

                        <h3 className="font-display text-3xl font-bold uppercase tracking-tight text-[#120722] transition-colors group-hover:text-violet-700">
                          {experience.title}
                        </h3>

                        <p className="mt-4 text-sm leading-6 text-purple-950/65">
                          {experience.description}
                        </p>
                      </div>

                      <div className="mt-10">
                        {experience.spec}

                        <div className="mt-7 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#120722] transition-colors group-hover:text-violet-700">
                          <span className="link-underline">
                            {experience.label}
                          </span>
                          <ArrowUpRight
                            size={15}
                            className="transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-pink-600"
                          />
                        </div>
                      </div>
                    </Link>
                  </TiltCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. FULL-BLEED 50/50 HIGH-CONTRAST SPLIT WITH SCROLL-SCALE */}
      <ScrollScaleBand>
        <section className="grid grid-cols-1 items-stretch lg:grid-cols-2">
          <Reveal direction="left" className="h-full">
            <TiltCard
              maxTilt={3.5}
              glowColor="rgba(236, 72, 153, 0.2)"
              className="bg-grid-dark relative flex h-full flex-col justify-between overflow-hidden bg-[#140B24] px-6 py-16 text-white sm:px-12 sm:py-24 lg:px-16"
            >
              <div
                aria-hidden="true"
                className="animate-float-slow pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-violet-600/35 blur-[95px]"
              />
              <div className="relative">
                <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-pink-300">
                  Collaborative Tables
                </p>
                <h2 className="font-display text-balance text-4xl font-bold uppercase leading-[0.95] sm:text-6xl">
                  Order together without the friction.
                </h2>
                <p className="mt-5 max-w-md text-sm leading-7 text-purple-100/72">
                  Share one invite link, add dishes to a single cart, chat in real
                  time, track your group budget, and confirm together before
                  checkout.
                </p>
              </div>

              <div className="relative mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-purple-300/15 pt-6">
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-purple-200/65">
                  Host-led approval · Shared cart
                </span>
                <Magnetic strength={0.2}>
                  <Link
                    to="/group-orders"
                    className="group inline-flex h-11 items-center gap-2 bg-white px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#120722] transition-colors hover:bg-pink-400 hover:text-[#0A0512]"
                  >
                    Open Group Orders
                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </Link>
                </Magnetic>
              </div>
            </TiltCard>
          </Reveal>

          <Reveal direction="right" delay={80} className="h-full">
            <TiltCard
              maxTilt={3.5}
              glowColor="rgba(124, 58, 237, 0.16)"
              className="relative flex h-full flex-col justify-between overflow-hidden bg-[#F1E9FF] px-6 py-16 text-[#120722] sm:px-12 sm:py-24 lg:px-16"
            >
              <div>
                <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-violet-700">
                  Remote MCP Server
                </p>
                <h2 className="font-display text-balance text-4xl font-bold uppercase leading-[0.95] sm:text-6xl">
                  Connect Twiggy to every AI client.
                </h2>
                <p className="mt-5 max-w-md text-sm leading-7 text-purple-950/70">
                  Wire Twiggy Genie directly into Claude, ChatGPT, or Cursor with
                  Streamable HTTP and OAuth 2.0 authentication.
                </p>

                <motion.div
                  whileHover={{ y: -3, scale: 1.015 }}
                  transition={BOUNCY_SPRING}
                  className="mt-8 border border-purple-950/15 bg-white px-4 py-3.5 font-mono text-xs text-violet-800 sm:text-sm"
                >
                  <p className="mb-1 text-[10px] uppercase tracking-[0.16em] text-purple-900/45">
                    Endpoint
                  </p>
                  <p className="truncate">
                    https://twiggy-mcp-server-ir14.onrender.com/mcp
                  </p>
                </motion.div>
              </div>

              <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-purple-950/15 pt-6">
                <Magnetic strength={0.2}>
                  <Link
                    to="/mcp"
                    className="brand-gradient-hover inline-flex h-11 items-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white"
                  >
                    Open MCP Playground
                    <ArrowUpRight size={14} />
                  </Link>
                </Magnetic>
                <Magnetic strength={0.2}>
                  <Link
                    to="/genie"
                    className="inline-flex h-11 items-center gap-2 border border-purple-950/20 px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#120722] transition-colors hover:border-violet-700 hover:bg-white"
                  >
                    Try Genie AI
                  </Link>
                </Magnetic>
              </div>
            </TiltCard>
          </Reveal>
        </section>
      </ScrollScaleBand>

      {/* 5. BOUNCY MAGAZINE INDEX LEDGER */}
      <section className="bg-white py-20 text-[#120722]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-10">
          <div className="divide-y divide-purple-950/12 border-y border-purple-950/12">
            {shortcuts.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.to} delay={idx * 80} direction="left">
                  <motion.div
                    whileHover={{ x: 8 }}
                    whileTap={{ scale: 0.99 }}
                    transition={PLAYFUL_SPRING}
                  >
                    <Link
                      to={item.to}
                      className="group flex flex-wrap items-center justify-between gap-4 py-7 transition-colors hover:bg-[#F8F4FF]/80 sm:px-5"
                    >
                      <div className="flex items-center gap-6 sm:gap-10">
                        <span className="font-mono text-xs tabular-nums text-violet-600">
                          {item.index}
                        </span>
                        <div className="flex items-center gap-3.5">
                          <motion.span
                            className="inline-flex"
                            whileHover={{ rotate: -12, scale: 1.25 }}
                            transition={PLAYFUL_SPRING}
                          >
                            <Icon
                              size={20}
                              strokeWidth={1.7}
                              className="text-purple-950/45 transition-colors group-hover:text-pink-600"
                            />
                          </motion.span>
                          <h3 className="font-display text-2xl font-bold uppercase tracking-tight text-[#120722] transition-colors group-hover:text-violet-700 sm:text-3xl">
                            <ElasticText>{item.title}</ElasticText>
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <span className="hidden text-sm text-purple-950/60 md:inline">
                          {item.description}
                        </span>
                        <ArrowRight
                          size={19}
                          className="text-purple-950/50 transition-transform duration-200 group-hover:translate-x-2 group-hover:text-pink-600"
                        />
                      </div>
                    </Link>
                  </motion.div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. MONUMENTAL SCROLL-RISING ONYX-PLUM FOOTER */}
      <footer ref={footerRef} className="overflow-hidden bg-[#0A0512] text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-8 border-b border-purple-300/15 pb-12 sm:flex-row sm:items-end">
            <motion.div style={{ y: footerWordY }}>
              <p className="font-display inline-block cursor-default text-6xl font-extrabold uppercase tracking-[0.06em] sm:text-8xl">
                <SplitCharHeading
                  text="Twiggy"
                  triggerOnView
                  stagger={0.05}
                  charClassName="brand-gradient-text-light"
                />
              </p>
              <p className="mt-2 font-mono text-xs uppercase tracking-[0.18em] text-purple-300/55">
                <TextScramble text="Food meets intelligence" />
              </p>
            </motion.div>

            <nav className="flex flex-wrap gap-x-8 gap-y-3 text-xs font-medium uppercase tracking-[0.12em] text-purple-200/75">
              {[
                { to: "/restaurants", label: "Restaurants" },
                { to: "/group-orders", label: "Group Orders" },
                { to: "/mcp", label: "MCP Playground" },
                { to: "/genie", label: "Genie AI" },
                { to: "/orders", label: "My Orders" },
              ].map((link) => (
                <motion.div
                  key={link.to}
                  whileHover={{ y: -3, scale: 1.06 }}
                  transition={BOUNCY_SPRING}
                >
                  <Link
                    to={link.to}
                    className="transition-colors hover:text-pink-400"
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-purple-300/45">
            <span>Twiggy · Ordering · Collaboration · MCP</span>
          </div>
        </div>
      </footer>
    </main>
  );
}

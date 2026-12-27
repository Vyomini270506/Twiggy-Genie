import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../services/authService";
import {
  Copy,
  Check,
  LogOut,
  Bot,
  MessageSquare,
  Terminal,
  Globe,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Reveal,
  InteractiveGlowField,
  Magnetic,
  fireConfetti,
  PLAYFUL_SPRING,
  SNAP_SPRING,
  BOUNCY_SPRING,
} from "../components/ScrollEffects";
import {
  SplitCharHeading,
  TextScramble,
  RotatingWords,
  KineticTypewriter,
} from "../components/TextAnimations";

const MCP_URL = "https://twiggy-mcp-server-ir14.onrender.com/mcp";

const guides = {
  Claude: {
    Icon: Bot,
    steps: [
      "Open Claude Settings.",
      "Go to Connectors.",
      "Select Add custom connector.",
      "Enter Twiggy Genie as the connector name.",
      "Paste the MCP URL.",
      "Complete the OAuth authorization using your Twiggy account.",
      "Start chatting with Claude and order food naturally.",
    ],
  },
  ChatGPT: {
    Icon: MessageSquare,
    steps: [
      "Open ChatGPT Settings.",
      "Navigate to Apps or Connectors.",
      "Enable Developer Mode if required by your account.",
      "Choose to create or add a custom MCP connector.",
      "Enter Twiggy Genie as the name.",
      "Paste the MCP URL.",
      "Complete the connection and authorization.",
      "Use Twiggy tools in your ChatGPT conversation.",
    ],
  },
  Cursor: {
    Icon: Terminal,
    steps: [
      "Open Cursor Settings.",
      "Navigate to MCP Servers.",
      "Add a new MCP server.",
      "Configure Twiggy Genie using the MCP URL.",
      "Save the configuration.",
      "Complete authorization if prompted.",
      "Start using Twiggy tools from Cursor.",
    ],
  },
  Other: {
    Icon: Globe,
    steps: [
      "Open your LLM application's MCP or integrations settings.",
      "Choose Add Remote MCP Server.",
      "Enter Twiggy Genie as the server name.",
      "Paste the MCP URL.",
      "Select Streamable HTTP as the transport if requested.",
      "Complete OAuth authorization if supported.",
      "Start ordering through natural language.",
    ],
  },
};

const samplePrompts = [
  "Find spicy vegetarian food under ₹300.",
  "Order two paneer pizzas.",
  "Show restaurants delivering within 30 minutes.",
  "Track my latest order.",
  "Find Jain-friendly food without peanuts.",
  "Cancel my current order.",
];

export default function MCPPlayground() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Claude");
  const [copied, setCopied] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(null);

  const copyURL = async (e) => {
    await navigator.clipboard.writeText(MCP_URL);
    fireConfetti(e);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyPrompt = async (prompt, index, e) => {
    try {
      await navigator.clipboard.writeText(prompt);
      fireConfetti(e);
      setCopiedPrompt(index);
      setTimeout(() => setCopiedPrompt(null), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="bg-grid-dark relative min-h-[calc(100vh-4rem)] overflow-x-clip bg-[#0A0512] text-purple-50">
      <InteractiveGlowField />

      <main className="relative mx-auto max-w-[1200px] px-4 py-12 sm:px-8 sm:py-16">
        {/* Top Context Row */}
        <div className="animate-fade-in mb-14 flex items-center justify-between gap-4 border-b border-purple-300/15 pb-5">
          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-purple-200/75">
            <TextScramble text="Twiggy Genie · MCP Playground" />
          </div>

       {/*  <button
            onClick={handleLogout}
            className="inline-flex h-9 items-center gap-2 border border-purple-300/25 px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-purple-100 transition-colors hover:border-pink-400 hover:text-white"
          >
            <LogOut size={13} />
            Logout
          </button> */} 
        </div>

        {/* Monumental Hero */}
        <section className="animate-fade-in mb-14 max-w-3xl">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-pink-400">
            <TextScramble text="Model Context Protocol" />
          </p>
          <h1 className="font-display text-balance text-5xl font-bold uppercase leading-[0.94] tracking-tight text-white sm:text-7xl">
            <SplitCharHeading text="Take Twiggy" hoverColor="#f472b6" stagger={0.028} />{" "}
            <RotatingWords
              words={["Anywhere.", "to Claude.", "to ChatGPT.", "to Cursor."]}
              interval={2200}
              className="brand-gradient-text-light"
            />
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-purple-200/70 sm:text-base">
            <KineticTypewriter
              text="Connect Twiggy Genie with your preferred AI assistant and browse menus, place orders, or track deliveries using natural language."
              speed={15}
              startDelay={350}
              cursorClassName="bg-pink-400"
            />
          </p>
        </section>

        {/* Server Endpoint Spec Bar */}
        <Reveal>
          <section className="mb-14 border border-purple-300/20 bg-[#140B24] p-7">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-bold uppercase text-white">
                Your Twiggy MCP Server
              </h2>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-purple-300/65">
                Streamable HTTP · OAuth 2.0
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex min-w-0 flex-1 items-center overflow-x-auto border border-purple-300/15 bg-[#0A0512] px-4 py-3.5 font-mono text-sm text-pink-300">
                <span className="truncate">{MCP_URL}</span>
              </div>

              <Magnetic strength={0.2}>
                <motion.button
                  onClick={copyURL}
                  whileTap={{ scale: 0.92 }}
                  transition={PLAYFUL_SPRING}
                  className={`inline-flex h-[50px] shrink-0 items-center justify-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.12em] transition-all whitespace-nowrap ${
                    copied
                      ? "bg-emerald-500 text-white"
                      : "brand-gradient-hover text-white"
                  }`}
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? "Copied!" : "Copy URL"}
                </motion.button>
              </Magnetic>
            </div>
          </section>
        </Reveal>

        {/* Client Setup Guides */}
        <Reveal delay={80}>
          <section className="mb-14">
            <h2 className="font-display text-3xl font-bold uppercase text-white sm:text-4xl">
              Connect your AI assistant
            </h2>
            <p className="mt-1.5 text-sm text-purple-200/65">
              Follow the setup steps for your preferred client.
            </p>

            <div className="mt-6 flex flex-wrap border-l border-t border-purple-300/20">
              {Object.keys(guides).map((name) => {
                const Icon = guides[name].Icon;
                const active = activeTab === name;

                return (
                  <button
                    key={name}
                    onClick={() => setActiveTab(name)}
                    className={`relative inline-flex items-center gap-2 border-b border-r border-purple-300/20 px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? "text-white"
                        : "bg-[#140B24] text-purple-200/75 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="mcp-active-tab"
                        transition={SNAP_SPRING}
                        className="brand-gradient absolute inset-0"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-2">
                      <Icon size={14} />
                      {name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="border border-t-0 border-purple-300/20 bg-[#140B24] p-7 sm:p-9 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={PLAYFUL_SPRING}
                >
                  <h3 className="font-display mb-7 text-2xl font-bold uppercase text-white">
                    Connect with {activeTab}
                  </h3>

                  <ol className="divide-y divide-purple-300/12">
                    {guides[activeTab].steps.map((step, index) => (
                      <motion.li
                        key={`${activeTab}-${index}`}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...PLAYFUL_SPRING, delay: index * 0.04 }}
                        className="flex items-start gap-5 py-4 first:pt-0 last:pb-0"
                      >
                        <span className="font-mono text-xs font-semibold tabular-nums text-pink-400">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <p className="text-sm leading-6 text-purple-100/85">
                          {step}
                        </p>
                      </motion.li>
                    ))}
                  </ol>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>
        </Reveal>

        {/* Example Prompts Matrix */}
        <Reveal delay={120}>
          <section>
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-purple-300/15 pb-4">
              <h2 className="font-display text-3xl font-bold uppercase text-white">
                What can you ask your AI?
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-purple-300/55">
                Click any prompt to copy
              </p>
            </div>

            <div className="grid border-l border-t border-purple-300/15 sm:grid-cols-2">
              {samplePrompts.map((prompt, index) => {
                const isCopied = copiedPrompt === index;

                return (
                  <motion.button
                    key={index}
                    type="button"
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    transition={BOUNCY_SPRING}
                    onClick={(e) => copyPrompt(prompt, index, e)}
                    className="group flex items-center justify-between gap-3 border-b border-r border-purple-300/15 bg-[#140B24] px-5 py-4 text-left text-sm text-purple-100/85 transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    <span>&ldquo;{prompt}&rdquo;</span>
                    {isCopied ? (
                      <Check
                        size={14}
                        className="shrink-0 text-emerald-400"
                      />
                    ) : (
                      <Copy
                        size={14}
                        className="shrink-0 text-purple-400/60 transition-colors group-hover:text-pink-400"
                      />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </section>
        </Reveal>

        <footer className="mt-16 border-t border-purple-300/15 pt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-purple-300/50">
          Powered by Twiggy Genie MCP
        </footer>
      </main>
    </div>
  );
}

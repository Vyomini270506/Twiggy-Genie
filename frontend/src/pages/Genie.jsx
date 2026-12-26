import { useState, useRef, useEffect } from "react";
import {
  Send,
  Sparkles,
  Bot,
  User,
  Loader2,
  RotateCcw,
  ArrowUpRight,
  AlertCircle,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import { agentAPI, isAgentConfigured } from "../services/uiCompatibility";
import {
  PLAYFUL_SPRING,
  BOUNCY_SPRING,
} from "../components/ScrollEffects";
import {
  SplitCharHeading,
  TextScramble,
  KineticTypewriter,
} from "../components/TextAnimations";

const INITIAL_MESSAGE = {
  role: "assistant",
  content:
    "Hey! I'm Twiggy Genie. Tell me what you're craving, and I'll help you find the perfect meal!",
};

export default function Genie() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const handleSend = async (e) => {
    e?.preventDefault();

    const userMessage = message.trim();

    if (!userMessage || loading) return;

    setError("");
    setMessage("");

    const updatedMessages = [
      ...messages,
      {
        role: "user",
        content: userMessage,
      },
    ];

    setMessages(updatedMessages);

    if (!isAgentConfigured) {
      const configMsg =
        "Genie AI agent is not configured yet. Connect VITE_AGENT_API_URL to chat with live recommendations.";
      setError(configMsg);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: configMsg,
        },
      ]);
      return;
    }

    setLoading(true);

    try {
      const chatHistory = updatedMessages.slice(1, -1).map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      const response = await agentAPI.post("/chat", {
        message: userMessage,
        chat_history: chatHistory,
      });

      const rawResponse = response.data?.response;

      let assistantText = "";

      if (typeof rawResponse === "string") {
        assistantText = rawResponse;
      } else if (Array.isArray(rawResponse)) {
        assistantText = rawResponse
          .map((block) =>
            typeof block === "string" ? block : block?.text || ""
          )
          .filter(Boolean)
          .join("\n");
      } else if (rawResponse?.text) {
        assistantText = rawResponse.text;
      }

      if (!assistantText.trim()) {
        assistantText =
          "I received an empty response. Please try again.";
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: assistantText,
        },
      ]);
    } catch (err) {
      if (!err.isConfigError) console.error("GENIE ERROR:", err);

      const errorMessage =
        err.response?.data?.detail ||
        err.message ||
        "I'm having trouble connecting right now. Please try again.";

      setError(errorMessage);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry! Something went wrong while processing your request.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const resetChat = () => {
    if (loading) return;

    setMessages([INITIAL_MESSAGE]);
    setError("");
    setMessage("");
  };

  const suggestions = [
    "Find spicy vegetarian food under ₹300",
    "Show restaurants delivering within 30 minutes",
    "Find Jain-friendly food without peanuts",
    "Suggest something delicious for dinner",
  ];

  return (
    <main className="bg-grid-subtle relative min-h-[calc(100vh-4rem)] overflow-hidden bg-[#F8F4FF] px-4 py-8 sm:px-8 sm:py-10">
      <div className="animate-fade-in relative mx-auto flex h-[calc(100vh-9rem)] min-h-[560px] max-w-4xl flex-col border border-purple-950/20 bg-white">
        {/* Sharp Onyx-Plum Header */}
        <div className="flex shrink-0 items-center justify-between bg-[#0A0512] px-6 py-5 text-white">
          <div className="flex items-center gap-3.5">
            <motion.div
              whileHover={{ rotate: 18, scale: 1.15 }}
              transition={PLAYFUL_SPRING}
              className="brand-gradient flex h-10 w-10 items-center justify-center text-white"
            >
              <motion.span
                animate={{ rotate: [0, 12, -8, 0] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
              >
                <Sparkles size={18} />
              </motion.span>
            </motion.div>

            <div>
              <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
                <SplitCharHeading text="Twiggy Genie" hoverColor="#f472b6" stagger={0.03} />
              </h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-purple-200/65">
                <TextScramble text="Personal AI Food Assistant" />
              </p>
            </div>
          </div>

          <button
            onClick={resetChat}
            disabled={loading}
            title="New conversation"
            className="inline-flex h-9 items-center gap-2 border border-purple-300/25 px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-purple-100 transition-colors hover:border-pink-400 hover:text-white disabled:opacity-40"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">New chat</span>
          </button>
        </div>

        {/* Chat stream */}
        <div
          data-lenis-prevent
          className="flex-1 space-y-5 overflow-y-auto bg-[#F8F4FF] p-5 sm:p-7"
        >
          <AnimatePresence initial={false}>
            {messages.map((msg, index) => (
              <motion.div
                key={index}
                initial={{
                  opacity: 0,
                  y: 18,
                  scale: 0.92,
                  x: msg.role === "user" ? 18 : -18,
                }}
                animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                transition={PLAYFUL_SPRING}
                className={`flex gap-3.5 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "assistant" && (
                  <motion.div
                    whileHover={{ rotate: -10, scale: 1.12 }}
                    transition={BOUNCY_SPRING}
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-[#0A0512] text-pink-400"
                  >
                    <Bot size={15} />
                  </motion.div>
                )}

                <motion.div
                  whileHover={{ y: -2 }}
                  transition={BOUNCY_SPRING}
                  className={`max-w-[85%] whitespace-pre-wrap break-words px-5 py-3.5 text-sm leading-6 ${
                    msg.role === "user"
                      ? "brand-gradient text-white shadow-[0_10px_24px_-12px_rgba(147,51,234,0.5)]"
                      : "border border-purple-950/15 bg-white text-[#120722]"
                  }`}
                >
                  {index === 0 && msg.role === "assistant" ? (
                    <KineticTypewriter
                      text={msg.content}
                      speed={18}
                      startDelay={180}
                      cursorClassName="bg-violet-600"
                      hideCursorWhenDone
                    />
                  ) : (
                    msg.content
                  )}
                </motion.div>

                {msg.role === "user" && (
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-purple-950/20 bg-white text-[#120722]">
                    <User size={15} />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={PLAYFUL_SPRING}
              className="flex items-center gap-3.5"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#0A0512] text-pink-400">
                <Bot size={15} />
              </div>

              <div className="inline-flex items-center gap-2.5 border border-purple-950/15 bg-white px-4 py-3">
                <Loader2 size={14} className="animate-spin text-pink-500" />
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-purple-900/60">
                  Genie is thinking
                </span>
                <span className="flex items-center gap-1" aria-hidden="true">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      animate={{ y: [0, -5, 0] }}
                      transition={{
                        duration: 0.65,
                        repeat: Infinity,
                        delay: dot * 0.14,
                        ease: "easeInOut",
                      }}
                      className="h-1.5 w-1.5 rounded-full bg-gradient-to-tr from-violet-600 to-pink-500"
                    />
                  ))}
                </span>
              </div>
            </motion.div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length === 1 && (
          <div className="border-t border-purple-950/12 bg-white px-6 py-5">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-purple-900/55">
              Try asking Genie
            </p>

            <div className="grid grid-cols-1 border-l border-t border-purple-950/12 sm:grid-cols-2">
              {suggestions.map((suggestion, index) => (
                <motion.button
                  key={index}
                  type="button"
                  onClick={() => setMessage(suggestion)}
                  whileHover={{ scale: 1.02, x: 3 }}
                  whileTap={{ scale: 0.96 }}
                  transition={PLAYFUL_SPRING}
                  className="group flex items-center justify-between gap-2 border-b border-r border-purple-950/12 bg-[#F8F4FF]/60 px-4 py-3 text-left text-xs font-medium text-[#120722] transition-colors hover:bg-[#F1E9FF]"
                >
                  <span className="truncate">{suggestion}</span>
                  <ArrowUpRight
                    size={13}
                    className="shrink-0 text-purple-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-pink-600"
                  />
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 border-t border-pink-400 bg-pink-50 px-6 py-2.5 text-xs font-medium text-pink-900">
            <AlertCircle size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="flex shrink-0 items-center gap-3 border-t border-purple-950/15 bg-white p-4 sm:px-6"
        >
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={loading}
            placeholder="Tell Genie what you're craving..."
            className="h-11 min-w-0 flex-1 border border-purple-950/15 bg-[#F8F4FF]/60 px-4 text-sm text-[#120722] placeholder:text-purple-400 transition-colors focus:border-violet-600 focus:bg-white focus:outline-none disabled:bg-purple-50"
          />

          <motion.button
            type="submit"
            whileHover={{ scale: 1.1, rotate: -6 }}
            whileTap={{ scale: 0.88, rotate: 6 }}
            transition={PLAYFUL_SPRING}
            disabled={!message.trim() || loading}
            aria-label="Send message"
            className="brand-gradient-hover flex h-11 w-12 shrink-0 items-center justify-center text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={16} />
          </motion.button>
        </form>
      </div>
    </main>
  );
}

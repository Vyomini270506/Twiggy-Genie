
import { useState, useRef, useEffect } from "react";
import {
  Send,
  Sparkles,
  Bot,
  User,
  Loader2,
  RotateCcw,
} from "lucide-react";

import { agentAPI } from "../services/api";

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
    setLoading(true);

    try {
      // Send previous conversation messages to the agent.
      const chatHistory = updatedMessages
        .slice(1, -1)
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
        }));

      const response = await agentAPI.post("/chat", {
        message: userMessage,
        chat_history: chatHistory,
      });

      console.log("GENIE API RESPONSE:", response.data);

      const rawResponse = response.data?.response;

      let assistantText = "";

      if (typeof rawResponse === "string") {
        assistantText = rawResponse;
      } else if (Array.isArray(rawResponse)) {
        assistantText = rawResponse
          .map((block) =>
            typeof block === "string"
              ? block
              : block?.text || ""
          )
          .filter(Boolean)
          .join("\n");
      } else if (rawResponse?.text) {
        assistantText = rawResponse.text;
      }

      if (!assistantText.trim()) {
        console.error("Empty or unsupported agent response:", response.data);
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
      console.error("GENIE ERROR:", err);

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
    <div className="min-h-screen bg-orange-50 px-4 py-8">
      <div className="mx-auto flex h-[85vh] max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-lg">

        {/* Header */}
        <div className="flex items-center justify-between bg-orange-500 p-5 text-white">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/20 p-2">
              <Sparkles size={26} />
            </div>

            <div>
              <h1 className="text-xl font-bold">
                Twiggy Genie
              </h1>
              <p className="text-sm text-orange-100">
                Your personal AI food assistant
              </p>
            </div>
          </div>

          <button
            onClick={resetChat}
            disabled={loading}
            title="New conversation"
            className="rounded-lg p-2 transition hover:bg-white/20 disabled:opacity-40"
          >
            <RotateCcw size={19} />
          </button>
        </div>

        {/* Chat messages */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-gray-50 p-5">

          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex gap-3 ${
                msg.role === "user"
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              {msg.role === "assistant" && (
                <div className="h-fit rounded-full bg-orange-100 p-2 text-orange-600">
                  <Bot size={20} />
                </div>
              )}

              <div
                className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 ${
                  msg.role === "user"
                    ? "bg-orange-500 text-white"
                    : "border border-gray-100 bg-white text-gray-800 shadow-sm"
                }`}
              >
                {msg.content}
              </div>

              {msg.role === "user" && (
                <div className="h-fit rounded-full bg-gray-200 p-2 text-gray-600">
                  <User size={20} />
                </div>
              )}
            </div>
          ))}

          {/* Loading */}
          {loading && (
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-orange-100 p-2 text-orange-600">
                <Bot size={20} />
              </div>

              <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-sm">
                <Loader2
                  size={17}
                  className="animate-spin text-orange-500"
                />
                <span className="text-sm text-gray-500">
                  Genie is thinking...
                </span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length === 1 && (
          <div className="border-t bg-white px-5 py-4">
            <p className="mb-3 text-sm font-medium text-gray-500">
              Try asking Genie:
            </p>

            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => setMessage(suggestion)}
                  className="rounded-full border border-orange-200 px-3 py-2 text-sm text-orange-700 transition hover:bg-orange-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="border-t bg-red-50 px-5 py-2 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="flex gap-3 border-t bg-white p-4"
        >
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={loading}
            placeholder="Tell Genie what you're craving..."
            className="min-w-0 flex-1 rounded-xl border px-4 py-3 outline-none transition focus:border-orange-500 disabled:bg-gray-100"
          />

          <button
            type="submit"
            disabled={!message.trim() || loading}
            className="flex items-center justify-center rounded-xl bg-orange-500 px-5 text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={19} />
          </button>
        </form>
      </div>
    </div>
  );
}

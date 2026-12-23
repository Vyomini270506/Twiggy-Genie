
import { useState } from "react";
import { Send, Sparkles, Bot, User } from "lucide-react";

export default function Genie() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hey! I'm Twiggy Genie. Tell me what you're craving, and I'll help you find the perfect meal!",
    },
  ]);

  const handleSend = () => {
    if (!message.trim()) return;

    setMessages((prev) => [
      ...prev,
      { role: "user", content: message.trim() },
    ]);

    setMessage("");
  };

  return (
    <div className="min-h-screen bg-orange-50 px-4 py-8">
      <div className="mx-auto flex h-[80vh] max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-lg">
        <div className="flex items-center gap-3 bg-orange-500 p-5 text-white">
          <Sparkles size={28} />
          <div>
            <h1 className="text-xl font-bold">Twiggy Genie</h1>
            <p className="text-sm text-orange-100">
              Your AI-powered food assistant
            </p>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex gap-3 ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {msg.role === "assistant" && (
                <div className="rounded-full bg-orange-100 p-2 text-orange-600">
                  <Bot size={20} />
                </div>
              )}

              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  msg.role === "user"
                    ? "bg-orange-500 text-white"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {msg.content}
              </div>

              {msg.role === "user" && (
                <div className="rounded-full bg-gray-200 p-2">
                  <User size={20} />
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-3 border-t p-4"
        >
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g. Suggest something spicy under ₹300..."
            className="flex-1 rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
          />

          <button
            type="submit"
            disabled={!message.trim()}
            className="rounded-xl bg-orange-500 px-5 text-white hover:bg-orange-600 disabled:opacity-50"
          >
            <Send size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}


import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../services/authService";
import {
  Copy,
  LogOut,
  Bot,
  MessageSquare,
  Code,
  ExternalLink,
} from "lucide-react";

const MCP_URL =
  "https://tion-camps-paper-formats.trycloudflare.com/mcp";

const guides = {
  Claude: {
    icon: "🤖",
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
    icon: "💬",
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
    icon: "⌨️",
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
    icon: "🌐",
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

export default function MCPPlayground() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Claude");
  const [copied, setCopied] = useState(false);

  const copyURL = async () => {
    await navigator.clipboard.writeText(MCP_URL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
        <div>
          <h1 className="text-xl font-bold">Twiggy Genie</h1>
          <p className="text-sm text-gray-400">MCP Playground</p>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg border border-gray-700 px-4 py-2 text-sm hover:bg-gray-800"
        >
          <LogOut size={16} />
          Logout
        </button>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-12">
        <div className="mb-10 text-center">
          <div className="mb-4 inline-flex rounded-2xl bg-purple-500/10 p-4">
            <Bot size={36} className="text-purple-400" />
          </div>

          <h2 className="text-4xl font-bold">
            Take Twiggy Anywhere.
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-gray-400">
            Connect Twiggy Genie with your favourite AI assistant
            and order food using natural language.
          </p>
        </div>

        <section className="mb-10 rounded-2xl border border-gray-800 bg-gray-900 p-6">
          <h3 className="mb-2 text-lg font-semibold">
            Your Twiggy MCP Server
          </h3>

          <p className="mb-4 text-sm text-gray-400">
            Use this remote MCP endpoint to connect compatible
            AI applications.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1 break-all rounded-lg bg-gray-950 p-4 font-mono text-sm text-purple-300">
              {MCP_URL}
            </div>

            <button
              onClick={copyURL}
              className="flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 py-3 font-medium hover:bg-purple-700"
            >
              <Copy size={17} />
              {copied ? "Copied!" : "Copy URL"}
            </button>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Transport: Streamable HTTP · Authentication: OAuth 2.0
          </p>
        </section>

        <section>
          <h3 className="mb-2 text-2xl font-bold">
            Connect your AI assistant
          </h3>

          <p className="mb-6 text-gray-400">
            Follow the instructions for your preferred platform.
          </p>

          <div className="mb-6 flex flex-wrap gap-3">
            {Object.keys(guides).map((name) => (
              <button
                key={name}
                onClick={() => setActiveTab(name)}
                className={`rounded-xl px-5 py-3 font-medium transition ${
                  activeTab === name
                    ? "bg-purple-600 text-white"
                    : "border border-gray-700 text-gray-300 hover:bg-gray-800"
                }`}
              >
                {guides[name].icon} {name}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-gray-800 bg-gray-900 p-6">
            <h4 className="mb-6 text-xl font-semibold">
              Connect with {activeTab}
            </h4>

            <ol className="space-y-5">
              {guides[activeTab].steps.map((step, index) => (
                <li key={index} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-500/15 text-sm font-bold text-purple-400">
                    {index + 1}
                  </span>
                  <p className="pt-1 text-gray-300">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-gray-800 bg-gray-900 p-6">
          <h3 className="mb-3 text-lg font-semibold">
            What can you ask your AI?
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              "Find spicy vegetarian food under ₹300.",
              "Order two paneer pizzas.",
              "Show restaurants delivering within 30 minutes.",
              "Track my latest order.",
              "Find Jain-friendly food without peanuts.",
              "Cancel my current order.",
            ].map((prompt, index) => (
              <div
                key={index}
                className="rounded-lg bg-gray-950 p-4 text-sm text-gray-300"
              >
                "{prompt}"
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-12 border-t border-gray-800 pt-6 text-center text-sm text-gray-500">
          Powered by Twiggy Genie MCP
        </footer>
      </main>
    </div>
  );
}

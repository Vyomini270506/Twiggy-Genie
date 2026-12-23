import { Link } from "react-router-dom";
import { ShoppingBag, Workflow, Sparkles } from "lucide-react";

const experiences = [
  {
    title: "Normal Ordering",
    description:
      "Explore restaurants, browse menus and order your favourite food.",
    icon: ShoppingBag,
    path: "/restaurants",
    label: "Explore Restaurants",
  },
  {
    title: "MCP Playground",
    description:
      "Discover Twiggy's MCP tools and execute operations through the protocol.",
    icon: Workflow,
    path: "/mcp",
    label: "Explore MCP",
  },
  {
    title: "Genie AI",
    description:
      "Tell Genie what you want. Let AI find dishes and manage your order.",
    icon: Sparkles,
    path: "/genie",
    label: "Talk to Genie",
  },
];

export default function Home() {
  return (
    <main className="max-w-7xl mx-auto px-8 py-20">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <p className="text-orange-500 font-semibold mb-4">
          YOUR FOOD, YOUR WAY
        </p>

        <h1 className="text-5xl font-bold text-gray-900 mb-6">
          Welcome to Twiggy.
          <br />
          <span className="text-orange-500">
            Food meets intelligence.
          </span>
        </h1>

        <p className="text-gray-500 text-lg">
          Order traditionally, explore AI-powered commerce through MCP,
          or let your personal food agent Genie handle everything.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {experiences.map((experience) => {
          const Icon = experience.icon;

          return (
            <div
              key={experience.title}
              className="border border-gray-200 rounded-2xl p-8 hover:shadow-xl transition-shadow"
            >
              <div className="bg-orange-100 text-orange-600 w-14 h-14 rounded-xl flex items-center justify-center mb-6">
                <Icon size={28} />
              </div>

              <h2 className="text-xl font-bold mb-3">
                {experience.title}
              </h2>

              <p className="text-gray-500 leading-relaxed mb-8">
                {experience.description}
              </p>

              <Link
                to={experience.path}
                className="inline-block bg-orange-500 hover:bg-orange-600 text-white px-5 py-3 rounded-lg font-medium transition"
              >
                {experience.label} →
              </Link>
            </div>
          );
        })}
      </div>
    </main>
  );
}
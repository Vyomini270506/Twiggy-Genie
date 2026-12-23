import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Restaurants from "./pages/Restaurants";
import RestaurantDetails from "./pages/RestaurantDetails";
function Placeholder({ title }) {
  return (
    <div className="max-w-7xl mx-auto px-8 py-16">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-gray-500 mt-3">
        This section is under development.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white">
        <Navbar />

        <Routes>
          <Route path="/" element={<Home />} />

  <Route path="/restaurants" element={<Restaurants />} />

  <Route path="/mcp" element={<Placeholder title="MCP Playground" />} />
  <Route path="/genie" element={<Placeholder title="Genie AI" />} />
  <Route path="/orders" element={<Placeholder title="My Orders" />} />
  <Route path="/profile" element={<Placeholder title="My Profile" />} />
        <Route
  path="/restaurants/:restaurantId"
  element={<RestaurantDetails />}
/>
        </Routes>
      </div>
    </BrowserRouter>
  );
}
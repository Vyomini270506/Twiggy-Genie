
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Checkout from "./pages/Checkout";
import OrderTracking from "./pages/OrderTracking";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Restaurants from "./pages/Restaurants";
import RestaurantDetails from "./pages/RestaurantDetails";
import Cart from "./pages/Cart";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Profile from "./pages/Profile";
import OrderHistory from "./pages/OrderHistory";
import Genie from "./pages/Genie";
import MCPPlayground from "./pages/MCPPlayground";
import GroupOrders from "./pages/GroupOrders";

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white">
        <Navbar />

        <Routes>
          <Route path="/" element={<Home />} />

          {/* Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Food ordering */}
          <Route path="/restaurants" element={<Restaurants />} />
          <Route
            path="/restaurants/:restaurantId"
            element={<RestaurantDetails />}
          />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />

          {/* Group ordering */}
          <Route path="/group-orders" element={<GroupOrders />} />
          <Route path="/group/:inviteCode" element={<GroupOrders />} />

          {/* AI ordering */}
          <Route path="/genie" element={<Genie />} />
          <Route path="/mcp" element={<MCPPlayground />} />

          {/* User account */}
          <Route path="/profile" element={<Profile />} />
          <Route path="/orders" element={<OrderHistory />} />
          <Route path="/orders/:orderId" element={<OrderTracking />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

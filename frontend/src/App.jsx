import { useCallback, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { MotionConfig, AnimatePresence } from "framer-motion";

import {
  SmoothScrollProvider,
  ScrollToTop,
  ScrollToTopButton,
  PageTransition,
} from "./components/ScrollEffects";
import BrandIntro from "./components/BrandIntro";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Restaurants from "./pages/Restaurants";
import RestaurantDetails from "./pages/RestaurantDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderHistory from "./pages/OrderHistory";
import OrderTracking from "./pages/OrderTracking";
import GroupOrders from "./pages/GroupOrders";
import Genie from "./pages/Genie";
import MCPPlayground from "./pages/MCPPlayground";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <PageTransition key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/restaurants" element={<Restaurants />} />
          <Route path="/restaurants/:restaurantId" element={<RestaurantDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<OrderHistory />} />
          <Route path="/orders/:orderId" element={<OrderTracking />} />
          <Route path="/group-orders" element={<GroupOrders />} />
          <Route path="/group/:inviteCode" element={<GroupOrders />} />
          <Route path="/genie" element={<Genie />} />
          <Route path="/mcp" element={<MCPPlayground />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </PageTransition>
    </AnimatePresence>
  );
}

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [revealed, setRevealed] = useState(false);

  const handleStartReveal = useCallback(() => {
    setRevealed(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
    setRevealed(true);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <SmoothScrollProvider>
          <ScrollToTop />
          {showIntro && (
            <BrandIntro
              onStartReveal={handleStartReveal}
              onComplete={handleIntroComplete}
            />
          )}
          <div
            className={`min-h-screen bg-[#F8F4FF] text-[#120722] transition-transform duration-[950ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
              revealed ? "" : "scale-[1.035] origin-center"
            }`}
          >
            <Navbar />
            <AnimatedRoutes />
            <ScrollToTopButton />
          </div>
        </SmoothScrollProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

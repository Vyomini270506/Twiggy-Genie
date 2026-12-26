import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Loader2, AlertCircle, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { signup } from "../services/authService";
import {
  InteractiveGlowField,
  Magnetic,
  fireConfetti,
  PLAYFUL_SPRING,
} from "../components/ScrollEffects";
import { SplitCharHeading, TextScramble } from "../components/TextAnimations";

export default function Signup() {
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from
    ? `${location.state.from.pathname}${location.state.from.search || ""}${location.state.from.hash || ""}`
    : "/restaurants";

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    diet: "non-veg",
    allergens: "",
    city: "",
    budget: 300,
    address: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload = {
        ...form,
        budget: Number(form.budget),
        allergens: form.allergens
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };

      await signup(payload);
      fireConfetti({ x: 0.5, y: 0.5 });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Signup failed.");
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    "w-full border border-purple-300/20 bg-[#0A0512] px-3.5 py-2.5 text-sm text-white placeholder:text-purple-400/50 transition-colors focus:border-pink-400 focus:outline-none";

  return (
    <div className="bg-grid-dark relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-[#0A0512] px-4 py-14 text-white">
      <InteractiveGlowField />

      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={PLAYFUL_SPRING}
        className="relative w-full max-w-xl"
      >
        <div className="mb-8">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-pink-300">
            <TextScramble text="New Member" />
          </p>
          <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] text-white">
            <SplitCharHeading
              text="Create your account"
              hoverColor="#f472b6"
              stagger={0.025}
            />
          </h1>
          <p className="mt-3 text-sm text-purple-200/70">
            Set up your Twiggy profile and dining preferences.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="border border-purple-300/20 bg-[#140B24] p-7 sm:p-8"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="signup-name"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                Name
              </label>
              <input
                id="signup-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                placeholder="Your full name"
                className={inputCls}
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="you@example.com"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="signup-password"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={6}
                placeholder="At least 6 characters"
                className={inputCls}
              />
            </div>

            <div>
              <label
                htmlFor="signup-diet"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                Diet
              </label>
              <select
                id="signup-diet"
                name="diet"
                value={form.diet}
                onChange={handleChange}
                className={inputCls}
              >
                <option value="veg">Vegetarian</option>
                <option value="non-veg">Non-vegetarian</option>
                <option value="jain">Jain</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="signup-budget"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                Default budget (₹)
              </label>
              <input
                id="signup-budget"
                type="number"
                name="budget"
                min="1"
                value={form.budget}
                onChange={handleChange}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="signup-allergens"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                Allergens{" "}
                <span className="text-purple-400/70">(comma-separated)</span>
              </label>
              <input
                id="signup-allergens"
                name="allergens"
                value={form.allergens}
                onChange={handleChange}
                placeholder="Peanuts, dairy, soy"
                className={inputCls}
              />
            </div>

            <div>
              <label
                htmlFor="signup-city"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                City
              </label>
              <input
                id="signup-city"
                name="city"
                value={form.city}
                onChange={handleChange}
                required
                className={inputCls}
                placeholder="Enter your city"
              />
            </div>

            <div>
              <label
                htmlFor="signup-address"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                Address
              </label>
              <input
                id="signup-address"
                name="address"
                value={form.address}
                onChange={handleChange}
                required
                className={inputCls}
                placeholder="Delivery address"
              />
            </div>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 border border-pink-400/60 bg-pink-500/15 px-3.5 py-2.5 text-sm text-pink-200">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Magnetic strength={0.14} className="mt-7 w-full">
            <button
              type="submit"
              disabled={loading}
              className="brand-gradient-hover flex h-12 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </Magnetic>

          <p className="mt-6 text-center text-sm text-purple-200/65">
            Already registered?{" "}
            <Link
              to="/login"
              state={{ from: location.state?.from }}
              className="link-underline font-semibold text-pink-300 hover:text-white"
            >
              Log in
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}

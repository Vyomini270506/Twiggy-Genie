import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Loader2, AlertCircle, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { login } from "../services/authService";
import {
  InteractiveGlowField,
  Magnetic,
  PLAYFUL_SPRING,
} from "../components/ScrollEffects";
import { SplitCharHeading, TextScramble } from "../components/TextAnimations";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from
    ? `${location.state.from.pathname}${location.state.from.search || ""}${location.state.from.hash || ""}`
    : "/restaurants";

  const [form, setForm] = useState({
    email: "",
    password: "",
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
      await login(form);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.detail || "Login failed. Check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-grid-dark relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-[#0A0512] px-4 py-14 text-white">
      <InteractiveGlowField />

      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={PLAYFUL_SPRING}
        className="relative w-full max-w-md"
      >
        <div className="mb-8">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-pink-300">
            <TextScramble text="Account Access" />
          </p>
          <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] text-white">
            <SplitCharHeading text="Welcome back" hoverColor="#f472b6" stagger={0.03} />
          </h1>
          <p className="mt-3 text-sm text-purple-200/70">
            Log in to your Twiggy account to continue ordering.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="border border-purple-300/20 bg-[#140B24] p-7 sm:p-8"
        >
          <div className="space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className="w-full border border-purple-300/20 bg-[#0A0512] px-3.5 py-2.5 text-sm text-white placeholder:text-purple-400/50 transition-colors focus:border-pink-400 focus:outline-none"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/75"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                className="w-full border border-purple-300/20 bg-[#0A0512] px-3.5 py-2.5 text-sm text-white placeholder:text-purple-400/50 transition-colors focus:border-pink-400 focus:outline-none"
                placeholder="Your password"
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
                  Logging in...
                </>
              ) : (
                <>
                  Log in
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </Magnetic>

          <p className="mt-6 text-center text-sm text-purple-200/65">
            Don't have an account?{" "}
            <Link
              to="/signup"
              state={{ from: location.state?.from }}
              className="link-underline font-semibold text-pink-300 hover:text-white"
            >
              Sign up
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}


import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { signup } from "../services/authService";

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
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Signup failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full max-w-lg p-8 rounded-2xl shadow-sm"
      >
        <h1 className="text-3xl font-bold">Create your account</h1>
        <p className="text-gray-500 mt-2 mb-7">
          Set up your Twiggy profile.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="w-full border rounded-xl px-4 py-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              className="w-full border rounded-xl px-4 py-3"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-2">Password</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={6}
              className="w-full border rounded-xl px-4 py-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Diet</label>
            <select
              name="diet"
              value={form.diet}
              onChange={handleChange}
              className="w-full border rounded-xl px-4 py-3"
            >
              <option value="veg">Vegetarian</option>
              <option value="non-veg">Non-vegetarian</option>
              <option value="jain">Jain</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Default budget (₹)
            </label>
            <input
              type="number"
              name="budget"
              min="1"
              value={form.budget}
              onChange={handleChange}
              className="w-full border rounded-xl px-4 py-3"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-2">
              Allergens (comma-separated)
            </label>
            <input
              name="allergens"
              value={form.allergens}
              onChange={handleChange}
              placeholder="Peanuts, dairy, soy"
              className="w-full border rounded-xl px-4 py-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">City</label>
            <input
              name="city"
              value={form.city}
              onChange={handleChange}
              required
              className="w-full border rounded-xl px-4 py-3"
              placeholder="Surat"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Address</label>
            <input
              name="address"
              value={form.address}
              onChange={handleChange}
              required
              className="w-full border rounded-xl px-4 py-3"
              placeholder="Delivery address"
            />
          </div>
        </div>

        {error && <p className="text-red-500 text-sm mt-4">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-6 bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>

        <p className="text-center text-gray-500 mt-5 text-sm">
          Already registered?{" "}
          <Link
            to="/login"
            state={{ from: location.state?.from }}
            className="text-orange-600 font-semibold"
          >
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}

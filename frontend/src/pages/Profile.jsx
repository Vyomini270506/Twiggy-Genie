
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { getProfile, updateProfile } from "../services/profileService";
import { logout } from "../services/authService";

export default function Profile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    diet: "veg",
    allergens: [],
    city: "",
    budget: 300,
    address: "",
  });

  const [allergenInput, setAllergenInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getProfile();

        setProfile({
          ...data,
          allergens: data.allergens || [],
        });

        setAllergenInput((data.allergens || []).join(", "));
      } catch (err) {
        if (
          err.response?.status === 401 ||
          !localStorage.getItem("twiggy_access_token")
        ) {
          navigate("/login");
        } else {
          setError(err.response?.data?.detail || "Could not load profile.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleChange = (e) => {
    setProfile((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    const payload = {
      diet: profile.diet,
      allergens: allergenInput
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      city: profile.city.trim(),
      budget: Number(profile.budget),
      address: profile.address.trim(),
    };

    try {
      const updated = await updateProfile(payload);

      setProfile((prev) => ({
        ...prev,
        ...updated,
      }));

      setAllergenInput(payload.allergens.join(", "));
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.detail || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-gray-500">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-2">
          <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 font-medium px-4 py-2 rounded-xl transition"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>

        <p className="text-gray-500 mt-2 mb-8">
          Manage your delivery and food preferences.
        </p>

        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl shadow-sm p-6 md:p-8 space-y-5"
        >
          <div>
            <label className="block text-sm font-medium mb-2">Name</label>
            <input
              value={profile.name}
              readOnly
              className="w-full border bg-gray-100 rounded-xl px-4 py-3 text-gray-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Email</label>
            <input
              value={profile.email}
              readOnly
              className="w-full border bg-gray-100 rounded-xl px-4 py-3 text-gray-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Dietary preference
            </label>
            <select
              name="diet"
              value={profile.diet}
              onChange={handleChange}
              className="w-full border rounded-xl px-4 py-3"
            >
              <option value="veg">Vegetarian</option>
              <option value="nonveg">Non-vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="jain">Jain</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Allergens
            </label>
            <input
              value={allergenInput}
              onChange={(e) => setAllergenInput(e.target.value)}
              placeholder="Peanuts, dairy, soy (comma-separated)"
              className="w-full border rounded-xl px-4 py-3"
            />
            <p className="text-xs text-gray-400 mt-1">
              List ingredients you need to avoid.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Default budget (₹)
            </label>
            <input
              type="number"
              name="budget"
              min="1"
              value={profile.budget}
              onChange={handleChange}
              required
              className="w-full border rounded-xl px-4 py-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">City</label>
            <input
              name="city"
              value={profile.city}
              onChange={handleChange}
              required
              className="w-full border rounded-xl px-4 py-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Delivery address
            </label>
            <textarea
              name="address"
              value={profile.address}
              onChange={handleChange}
              required
              rows={3}
              className="w-full border rounded-xl px-4 py-3 resize-none"
            />
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}
          {success && <p className="text-green-600 text-sm">{success}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>

          <Link
            to="/cart"
            className="block text-center text-orange-600 hover:text-orange-700 font-medium"
          >
            Go to cart →
          </Link>
        </form>
      </div>
    </div>
  );
}

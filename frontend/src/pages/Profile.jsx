import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { getProfile, updateProfile } from "../services/profileService";
import { logout } from "../services/authService";
import {
  Reveal,
  Magnetic,
  fireConfetti,
} from "../components/ScrollEffects";
import { SplitCharHeading, TextScramble } from "../components/TextAnimations";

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
      fireConfetti({ x: 0.5, y: 0.55 });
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

  const inputCls =
    "w-full border border-purple-950/15 bg-[#F8F4FF]/60 px-3.5 py-2.5 text-sm text-[#120722] placeholder:text-purple-400 transition-colors focus:border-violet-600 focus:bg-white focus:outline-none";

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="skeleton mb-8 h-12 w-48" />
        <div className="skeleton h-[520px]" />
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8F4FF] px-4 py-12 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="animate-fade-in mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-purple-950/15 pb-6">
          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-violet-700">
              <TextScramble text="Account Settings" />
            </p>
            <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] text-[#120722]">
              <SplitCharHeading text="My Profile" hoverColor="#ec4899" stagger={0.032} />
            </h1>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex h-10 items-center gap-2 border border-pink-400 bg-white px-4 text-xs font-semibold uppercase tracking-[0.12em] text-pink-700 transition-colors hover:bg-pink-50"
          >
            <LogOut size={14} />
            Logout
          </button>
        </div>

        <Reveal>
          <form
            onSubmit={handleSave}
            className="border border-purple-950/15 bg-white p-7 sm:p-9"
          >
            <div className="grid grid-cols-1 gap-4 border-b border-purple-950/12 pb-6 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-900/55">
                  Name
                </label>
                <input
                  value={profile.name}
                  readOnly
                  className="w-full border border-purple-950/10 bg-[#F1E9FF]/50 px-3.5 py-2.5 text-sm text-purple-900/70"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-900/55">
                  Email
                </label>
                <input
                  value={profile.email}
                  readOnly
                  className="w-full border border-purple-950/10 bg-[#F1E9FF]/50 px-3.5 py-2.5 text-sm text-purple-900/70"
                />
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-diet"
                    className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-950/75"
                  >
                    Dietary preference
                  </label>
                  <select
                    id="profile-diet"
                    name="diet"
                    value={profile.diet}
                    onChange={handleChange}
                    className={inputCls}
                  >
                    <option value="veg">Vegetarian</option>
                    <option value="nonveg">Non-vegetarian</option>
                    <option value="eggetarian">Eggetarian</option>
                    <option value="jain">Jain</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="profile-budget"
                    className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-950/75"
                  >
                    Default budget (₹)
                  </label>
                  <input
                    id="profile-budget"
                    type="number"
                    name="budget"
                    min="1"
                    value={profile.budget}
                    onChange={handleChange}
                    required
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-allergens"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-950/75"
                >
                  Allergens
                </label>
                <input
                  id="profile-allergens"
                  value={allergenInput}
                  onChange={(e) => setAllergenInput(e.target.value)}
                  placeholder="Peanuts, dairy, soy (comma-separated)"
                  className={inputCls}
                />
                <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-purple-900/45">
                  List ingredients you need to avoid
                </p>
              </div>

              <div>
                <label
                  htmlFor="profile-city"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-950/75"
                >
                  City
                </label>
                <input
                  id="profile-city"
                  name="city"
                  value={profile.city}
                  onChange={handleChange}
                  required
                  className={inputCls}
                />
              </div>

              <div>
                <label
                  htmlFor="profile-address"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-purple-950/75"
                >
                  Delivery address
                </label>
                <textarea
                  id="profile-address"
                  name="address"
                  value={profile.address}
                  onChange={handleChange}
                  required
                  rows={3}
                  className={`${inputCls} resize-none`}
                />
              </div>
            </div>

            {error && (
              <div className="mt-5 flex items-center gap-2.5 border border-pink-400 bg-pink-50 px-3.5 py-2.5 text-sm text-pink-900">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="animate-fade-in mt-5 flex items-center gap-2.5 border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
                <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                <span>{success}</span>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-4 border-t border-purple-950/12 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <Magnetic strength={0.18}>
                <button
                  type="submit"
                  disabled={saving}
                  className="brand-gradient-hover inline-flex h-11 items-center justify-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </Magnetic>

              <Link
                to="/cart"
                className="group inline-flex items-center justify-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-violet-700 hover:text-pink-600"
              >
                <span className="link-underline">Go to cart</span>
                <ArrowRight
                  size={14}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
            </div>
          </form>
        </Reveal>
      </div>
    </main>
  );
}

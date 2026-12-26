import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import {
  Users,
  Copy,
  Plus,
  ArrowRight,
  CheckCircle,
  Trash2,
  Minus,
  RefreshCw,
  ShoppingBag,
  Clock,
  Send,
  MessageCircle,
  ArrowLeft,
  Utensils,
  Wallet,
  CalendarClock,
  Crown,
  ChefHat,
  ShoppingBasket,
  CircleCheck,
  Loader2,
  Link2,
  PackageCheck,
  ChevronRight,
  X,
  Search,
  ClipboardCheck,
  AlertCircle,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import { backendAPI, isBackendConfigured } from "../services/uiCompatibility";
import { getRestaurants, getRestaurantMenu } from "../services/restaurantService";
import {
  Reveal,
  InteractiveGlowField,
  Magnetic,
  fireConfetti,
  fireCelebration,
  PLAYFUL_SPRING,
  BOUNCY_SPRING,
} from "../components/ScrollEffects";
import {
  SplitCharHeading,
  TextScramble,
  RotatingWords,
} from "../components/TextAnimations";

const money = (value) => `₹${Number(value || 0).toFixed(2)}`;

const statusTextClass = (status) => {
  if (status === "COMPLETED") return "text-emerald-700";
  if (status === "OPEN") return "text-violet-700";
  return "text-purple-400";
};

const statusDarkTextClass = (status) => {
  if (status === "COMPLETED") return "text-emerald-400";
  if (status === "OPEN") return "text-pink-300";
  return "text-purple-300";
};

const initials = (name = "User") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function Notice({ type = "success", children, onClose }) {
  const isError = type === "error";

  return (
    <AnimatePresence>
      {children && (
        <motion.div
          key={children}
          initial={{ opacity: 0, y: -14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.96 }}
          transition={PLAYFUL_SPRING}
          className={`mb-5 flex items-start justify-between gap-3 border px-4 py-3 text-sm ${
            isError
              ? "border-pink-400 bg-pink-50 text-pink-900"
              : "border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {isError ? (
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-pink-600" />
            ) : (
              <CircleCheck size={15} className="mt-0.5 shrink-0 text-emerald-600" />
            )}
            <span>{children}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Dismiss notification"
            className="shrink-0 opacity-60 transition-opacity hover:opacity-100"
          >
            <X size={15} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function GroupOrders() {
  const { inviteCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(null);
  const [groups, setGroups] = useState([]);
  const [group, setGroup] = useState(null);

  const [restaurants, setRestaurants] = useState([]);
  const [restaurantId, setRestaurantId] = useState("");
  const [budgetLimit, setBudgetLimit] = useState("");
  const [expiryHours, setExpiryHours] = useState("2");

  const [cart, setCart] = useState([]);
  const [members, setMembers] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [messages, setMessages] = useState([]);

  const [chatMessage, setChatMessage] = useState("");
  const [confirmationId, setConfirmationId] = useState("");
  const [additionalConfirmation, setAdditionalConfirmation] = useState(false);
  const [dishSearch, setDishSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [adding, setAdding] = useState(null);
  const [sendingMessage, setSendingMessage] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const groupId = group?.id ?? group?.group_id;
  const selectedRestaurantId = group?.restaurant_id;
  const isHost = Boolean(group?.is_host);
  const isCompleted = group?.status === "COMPLETED";
  const isOpen = group?.status === "OPEN";

  const allConfirmed =
    members.length > 0 && members.every((member) => member.confirmed);
  const confirmedCount = members.filter((member) => member.confirmed).length;
  const joinAttemptRef = useRef("");
  const totalAmount = cart.reduce(
    (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
    0
  );

  const inviteLink = group?.invite_code
    ? `${window.location.origin}/group/${group.invite_code}`
    : "";

  const filteredDishes = dishes.filter((dish) =>
    dish.name?.toLowerCase().includes(dishSearch.toLowerCase())
  );

  // AUTHENTICATION
  useEffect(() => {
    if (!isBackendConfigured) {
      setError(
        "Backend API is not configured yet. Connect VITE_BACKEND_API_URL to use group orders."
      );
      return;
    }

    const token = localStorage.getItem("twiggy_access_token");

    if (!token) {
      navigate("/login", {
        replace: true,
        state: inviteCode
          ? {
              from: {
                pathname: location.pathname,
                search: location.search,
                hash: location.hash,
              },
            }
          : undefined,
      });
      return;
    }

    const verifyUser = async () => {
      try {
        const response = await backendAPI.get("/api/me");
        setCurrentUser(response.data);
      } catch {
        localStorage.removeItem("twiggy_access_token");
        navigate("/login", {
          replace: true,
          state: {
            from: {
              pathname: location.pathname,
              search: location.search,
              hash: location.hash,
            },
          },
        });
      }
    };

    verifyUser();
  }, [inviteCode, location.pathname, location.search, location.hash, navigate]);

  const fetchMyGroups = useCallback(async () => {
    try {
      const response = await backendAPI.get("/group-orders/mine");
      setGroups(response.data.groups || []);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load your group orders."
      );
    }
  }, []);

  const fetchGroupDetails = useCallback(async (id) => {
    const response = await backendAPI.get(`/group-orders/${id}`);
    setGroup(response.data);
  }, []);

  const fetchGroupCart = useCallback(async (id) => {
    if (!id) return;

    try {
      setCartLoading(true);
      const response = await backendAPI.get(`/group-orders/${id}/cart`);

      setCart(response.data.items || []);
      const uniqueMembers = [
        ...new Map(
          (response.data.members || []).map((member) => [
            String(member.user_id),
            member,
          ])
        ).values(),
      ];

      setMembers(uniqueMembers);

      if (response.data.confirmation_requested !== undefined) {
        setGroup((previous) =>
          previous
            ? {
                ...previous,
                confirmation_requested: response.data.confirmation_requested,
              }
            : previous
        );
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load group cart.");
    } finally {
      setCartLoading(false);
    }
  }, []);

  const fetchMessages = useCallback(async (id) => {
    if (!id) return;

    try {
      const response = await backendAPI.get(`/group-orders/${id}/messages`);
      setMessages(response.data.messages || []);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load group chat.");
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const initialize = async () => {
      try {
        setInitialLoading(true);
        setError("");

        if (inviteCode) {
          if (joinAttemptRef.current === inviteCode) return;
          joinAttemptRef.current = inviteCode;

          const joinResponse = await backendAPI.post(
            `/group-orders/join/${inviteCode}`
          );

          const id = joinResponse.data.group_id ?? joinResponse.data.id;
          if (!id) throw new Error("Invalid group response.");

          await fetchGroupDetails(id);
          await fetchGroupCart(id);
          await fetchMessages(id);
          setMessage("You are now in the group!");
        } else {
          const restaurantResponse = await getRestaurants();
          setRestaurants(restaurantResponse || []);
          await fetchMyGroups();
        }
      } catch (err) {
        setError(
          err.response?.data?.detail ||
            err.message ||
            "Unable to load group orders."
        );
      } finally {
        setInitialLoading(false);
      }
    };

    initialize();
  }, [
    currentUser,
    inviteCode,
    fetchGroupDetails,
    fetchGroupCart,
    fetchMessages,
    fetchMyGroups,
  ]);

  useEffect(() => {
    if (!selectedRestaurantId) return;

    const fetchMenu = async () => {
      try {
        setMenuLoading(true);

        const response = await getRestaurantMenu(selectedRestaurantId);

        setDishes(
          (response.menu || []).map((dish) => ({
            ...dish,
            is_available: dish.available,
          }))
        );
      } catch (err) {
        setError(
          err.response?.data?.detail || "Unable to load restaurant menu."
        );
      } finally {
        setMenuLoading(false);
      }
    };

    fetchMenu();
  }, [selectedRestaurantId]);

  useEffect(() => {
    if (!groupId) return;

    const interval = setInterval(() => {
      fetchGroupCart(groupId);
      fetchMessages(groupId);
    }, 5000);

    return () => clearInterval(interval);
  }, [groupId, fetchGroupCart, fetchMessages]);

  useEffect(() => {
    if (!currentUser || groupId || inviteCode) return;

    const interval = setInterval(fetchMyGroups, 15000);

    return () => clearInterval(interval);
  }, [currentUser, groupId, inviteCode, fetchMyGroups]);

  const openGroup = async (id) => {
    try {
      setLoading(true);
      setError("");
      setMessage("");
      setConfirmationId("");

      await fetchGroupDetails(id);
      await fetchGroupCart(id);
      await fetchMessages(id);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to open group.");
    } finally {
      setLoading(false);
    }
  };

  const createGroup = async () => {
    if (!restaurantId) {
      setError("Please select a restaurant.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await backendAPI.post("/group-orders/", {
        restaurant_id: restaurantId,
        budget_limit: budgetLimit ? Number(budgetLimit) : null,
        expiry_hours: Number(expiryHours),
      });

      const id = response.data.group_id ?? response.data.id;

      if (!id) throw new Error("Group created but ID was not returned.");

      await fetchGroupDetails(id);
      await fetchGroupCart(id);
      await fetchMessages(id);
      await fetchMyGroups();

      fireCelebration();
      setMessage("Group created successfully!");
    } catch (err) {
      setError(
        err.response?.data?.detail || err.message || "Unable to create group."
      );
    } finally {
      setLoading(false);
    }
  };

  const copyInvite = async (e) => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      fireConfetti(e);
      setMessage("Invite link copied!");
    } catch {
      setError("Unable to copy invite link.");
    }
  };

  const resetFrontendConfirmation = () => {
    setConfirmationId("");
    setAdditionalConfirmation(false);

    setGroup((previous) =>
      previous
        ? {
            ...previous,
            confirmation_requested: false,
          }
        : previous
    );
  };

  const addDish = async (dish, event) => {
    try {
      setAdding(dish.id);
      setError("");
      setMessage("");

      await backendAPI.post(`/group-orders/${groupId}/items`, {
        dish_id: dish.id,
        quantity: 1,
      });

      resetFrontendConfirmation();

      fireConfetti(event);
      setMessage(`${dish.name} added to the group cart.`);
      await fetchGroupCart(groupId);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to add dish.");
    } finally {
      setAdding(null);
    }
  };

  const updateQuantity = async (item, quantity) => {
    const itemId = item.item_id ?? item.id;

    if (!itemId) return setError("Invalid cart item.");
    if (quantity < 1) return deleteItem(item);

    try {
      setError("");

      await backendAPI.patch(`/group-orders/${groupId}/items/${itemId}`, {
        quantity,
      });

      resetFrontendConfirmation();
      await fetchGroupCart(groupId);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to update quantity.");
    }
  };

  const deleteItem = async (item) => {
    const itemId = item.item_id ?? item.id;

    if (!itemId) return setError("Invalid cart item.");

    try {
      setError("");

      await backendAPI.delete(`/group-orders/${groupId}/items/${itemId}`);

      resetFrontendConfirmation();
      setMessage("Item removed from group cart.");

      await fetchGroupCart(groupId);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to remove item.");
    }
  };

  const sendChatMessage = async (e) => {
    e.preventDefault();

    const text = chatMessage.trim();

    if (!text || !groupId || sendingMessage) return;

    try {
      setSendingMessage(true);
      setError("");

      await backendAPI.post(`/group-orders/${groupId}/messages`, {
        message: text,
      });

      setChatMessage("");
      await fetchMessages(groupId);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to send message.");
    } finally {
      setSendingMessage(false);
    }
  };

  const requestConfirmation = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await backendAPI.post(
        `/group-orders/${groupId}/preview`
      );

      setConfirmationId(response.data.confirmation_id || "");
      setAdditionalConfirmation(false);

      setGroup((previous) =>
        previous
          ? {
              ...previous,
              confirmation_requested: true,
            }
          : previous
      );

      setMessage("Confirmation requested. Every member must confirm.");

      await fetchGroupCart(groupId);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to request confirmation."
      );
    } finally {
      setLoading(false);
    }
  };

  const confirmParticipation = async () => {
    try {
      setLoading(true);
      setError("");

      await backendAPI.post(`/group-orders/${groupId}/confirm`);

      fireConfetti({ x: 0.5, y: 0.55 });
      setMessage("Your confirmation has been recorded.");

      await fetchGroupCart(groupId);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to confirm participation."
      );
    } finally {
      setLoading(false);
    }
  };

  const placeGroupOrder = async () => {
    if (!confirmationId) {
      setError(
        "Request final confirmation again before placing the order."
      );
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await backendAPI.post(`/group-orders/${groupId}/place`, {
        confirmation_id: confirmationId,
        additional_confirmation: additionalConfirmation,
      });

      const orderId = response.data.order_id ?? response.data.id;

      setGroup((previous) =>
        previous
          ? {
              ...previous,
              status: "COMPLETED",
              final_order_id: orderId,
            }
          : previous
      );

      setConfirmationId("");

      fireCelebration();
      setMessage(
        `Group order placed successfully! Order ID: ${orderId ?? "Created"}`
      );

      await fetchGroupDetails(groupId);
      await fetchGroupCart(groupId);
      await fetchMyGroups();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to place group order.");
    } finally {
      setLoading(false);
    }
  };

  const backToGroups = async () => {
    setGroup(null);
    setCart([]);
    setMembers([]);
    setMessages([]);
    setDishes([]);
    setConfirmationId("");
    setMenuOpen(false);
    setError("");
    setMessage("");

    navigate("/group-orders");

    await fetchMyGroups();
  };

  const inputCls =
    "w-full border border-purple-950/15 bg-[#F8F4FF]/60 px-3.5 py-2.5 text-sm text-[#120722] transition-colors focus:border-violet-600 focus:bg-white focus:outline-none";

  if (initialLoading || !currentUser) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#F8F4FF]">
        <div className="text-center">
          <Loader2
            size={24}
            className="mx-auto mb-3 animate-spin text-violet-700"
          />
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-purple-950">
            Preparing your table
          </p>
        </div>
      </main>
    );
  }

  // GROUP LIST / CREATE
  if (!group) {
    return (
      <main className="w-full min-w-0 max-w-full overflow-x-clip min-h-[calc(100vh-4rem)] bg-[#F8F4FF] pb-20">
        {/* Full-bleed dark editorial header */}
        <section className="bg-grid-dark relative overflow-hidden bg-[#0A0512] text-white">
          <InteractiveGlowField />
          <div className="relative mx-auto max-w-[1440px] px-4 py-14 sm:px-8 sm:py-20 lg:px-10">
            <div className="max-w-3xl">
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-pink-300">
                <TextScramble text="Shared Dining" />
              </p>

              <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] tracking-tight text-white sm:text-7xl">
                <SplitCharHeading
                  text="Group orders,"
                  hoverColor="#f472b6"
                  stagger={0.025}
                />{" "}
                <RotatingWords
                  words={[
                    "made effortless.",
                    "made playful.",
                    "made social.",
                    "made instant.",
                  ]}
                  interval={2500}
                  className="brand-gradient-text-light"
                />
              </h1>

              <p className="mt-5 max-w-lg text-sm leading-7 text-purple-100/70 sm:text-base">
                Bring everyone to one table. Pick a restaurant, share a single
                cart, chat live, and confirm one combined order.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.14em] text-purple-200/80">
                <span className="inline-flex items-center gap-1.5">
                  <Users size={13} className="text-pink-400" />
                  Order with friends
                </span>
                <span className="text-purple-500">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <ShoppingBag size={13} className="text-violet-400" />
                  One shared cart
                </span>
                <span className="text-purple-500">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle size={13} className="text-fuchsia-400" />
                  Group confirmation
                </span>
              </div>
            </div>
          </div>
        </section>

        <main className="w-full min-w-0 max-w-full overflow-x-clip min-h-[calc(100vh-4rem)] bg-[#F8F4FF] pb-20">
          <Notice type="success" onClose={() => setMessage("")}>
            {message}
          </Notice>
          <Notice type="error" onClose={() => setError("")}>
            {error}
          </Notice>

          <div className="grid w-full min-w-0 grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
            {/* CREATE GROUP */}
            <Reveal direction="left" className="w-full min-w-0">
              <section className="w-full min-w-0 border border-purple-950/15 bg-white p-4 sm:p-8">
                <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-violet-700">
                  New Session
                </p>
                <h2 className="font-display text-3xl font-bold uppercase text-[#120722]">
                  Start a new group
                </h2>
                <p className="mt-1 text-sm text-purple-950/60">
                  Choose a kitchen, optional budget, and invite window.
                </p>

                <div className="mt-7 space-y-5">
                  <div>
                    <label
                      htmlFor="group-restaurant"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.12em] text-purple-950/75"
                    >
                      Choose restaurant
                    </label>
                    <select
                      id="group-restaurant"
                      value={restaurantId}
                      onChange={(e) => setRestaurantId(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Select a restaurant</option>
                      {restaurants.map((restaurant) => (
                        <option
                          key={restaurant.id}
                          value={restaurant.id}
                          disabled={!restaurant.is_open}
                        >
                          {restaurant.name}
                          {!restaurant.is_open ? " (Closed)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="group-budget"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.12em] text-purple-950/75"
                    >
                      Group budget{" "}
                      <span className="text-purple-400">(optional)</span>
                    </label>
                    <div className="relative">
                      <Wallet
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-500"
                        size={15}
                      />
                      <input
                        id="group-budget"
                        type="number"
                        min="1"
                        placeholder="Enter budget in ₹"
                        value={budgetLimit}
                        onChange={(e) => setBudgetLimit(e.target.value)}
                        className={`${inputCls} pl-10 font-mono tabular-nums`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="group-expiry"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.12em] text-purple-950/75"
                    >
                      Group expiry
                    </label>
                    <div className="relative">
                      <CalendarClock
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-500"
                        size={15}
                      />
                      <select
                        id="group-expiry"
                        value={expiryHours}
                        onChange={(e) => setExpiryHours(e.target.value)}
                        className={`${inputCls} appearance-none pl-10`}
                      >
                        {[1, 2, 3, 4, 6, 12, 24].map((hours) => (
                          <option key={hours} value={hours}>
                            Expires in {hours} {hours === 1 ? "hour" : "hours"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <Magnetic strength={0.14} className="mt-7 w-full">
                  <button
                    onClick={createGroup}
                    disabled={loading || !restaurantId}
                    className="brand-gradient-hover flex h-12 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Plus size={15} />
                    )}
                    {loading ? "Creating your group..." : "Create Group"}
                  </button>
                </Magnetic>
              </section>
            </Reveal>

            {/* YOUR GROUPS */}
            <Reveal direction="right" delay={80} className="w-full min-w-0">
              <section>
                <div className="mb-5 flex items-end justify-between gap-4 border-b border-purple-950/15 pb-4">
                  <div>
                    <h2 className="font-display text-3xl font-bold uppercase text-[#120722]">
                      Your groups
                    </h2>
                    <p className="text-sm text-purple-950/60">
                      Pick up where you left off.
                    </p>
                  </div>

                  <button
                    onClick={fetchMyGroups}
                    className="inline-flex h-9 items-center gap-1.5 border border-purple-950/20 bg-white px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#120722] transition-colors hover:border-violet-600"
                  >
                    <RefreshCw size={12} />
                    Refresh
                  </button>
                </div>

                {groups.length === 0 ? (
                  <div className="border border-dashed border-purple-950/25 bg-white px-6 py-16 text-center">
                    <Users size={26} className="mx-auto mb-3 text-purple-400" />
                    <h3 className="font-display text-2xl font-bold uppercase text-[#120722]">
                      No group orders yet
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-xs text-sm text-purple-950/60">
                      Start a group order and share the invite link with your
                      friends.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-purple-950/15 border border-purple-950/15 bg-white">
                    {groups.map((item) => (
                      <div key={item.id} className="p-6 transition-colors hover:bg-[#F8F4FF]/50">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#0A0512] text-pink-400">
                              <Utensils size={17} />
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-display truncate text-2xl font-bold uppercase text-[#120722]">
                                {item.restaurant_name || "Group Order"}
                              </h3>
                              <p className="font-mono text-[11px] tabular-nums text-purple-900/50">
                                GROUP #{item.id}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] ${statusTextClass(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </div>

                        <div className="my-5 grid grid-cols-3 divide-x divide-purple-950/10 border-y border-purple-950/10 bg-[#F8F4FF] py-3">
                          <div className="text-center">
                            <p className="font-mono text-base font-bold tabular-nums text-[#120722]">
                              {item.members?.length || 0}
                            </p>
                            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-purple-900/50">
                              Members
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="font-mono text-base font-bold tabular-nums text-[#120722]">
                              {item.item_count ?? 0}
                            </p>
                            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-purple-900/50">
                              Items
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="font-mono text-base font-bold tabular-nums text-[#120722]">
                              {money(item.total_amount)}
                            </p>
                            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-purple-900/50">
                              Total
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs text-purple-900/55">
                            Hosted by{" "}
                            <span className="font-semibold text-[#120722]">
                              {item.host_name || "Unknown"}
                            </span>
                          </p>

                          <button
                            onClick={() => openGroup(item.id)}
                            disabled={loading}
                            className="brand-gradient-hover inline-flex h-9 items-center gap-1.5 px-5 text-xs font-semibold uppercase tracking-[0.1em] text-white disabled:opacity-50"
                          >
                            Open group
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </Reveal>
          </div>
          </main>
      </main>
    );
  }

  // GROUP DASHBOARD
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8F4FF]">
      {/* Dark Summary Header Band */}
      <section className="bg-grid-dark relative overflow-hidden bg-[#0A0512] text-white">
        <InteractiveGlowField />
        <div className="relative mx-auto max-w-[1440px] px-4 py-8 sm:px-8 sm:py-10 lg:px-10">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={backToGroups}
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-purple-200/70 transition-colors hover:text-pink-300"
            >
              <ArrowLeft size={14} />
              All group orders
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {inviteLink && (
                <button
                  onClick={copyInvite}
                  className="inline-flex h-9 items-center gap-2 border border-purple-300/25 px-4 text-xs font-semibold uppercase tracking-[0.1em] text-purple-100 transition-colors hover:border-pink-400 hover:text-white"
                >
                  <Copy size={13} />
                  Invite
                </button>
              )}

              <button
                onClick={() => setMenuOpen(true)}
                disabled={!isOpen}
                className="brand-gradient-hover inline-flex h-9 items-center gap-2 px-4 text-xs font-semibold uppercase tracking-[0.1em] text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Utensils size={13} />
                Restaurant Menu
                <ChevronRight size={13} />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-purple-200/65">
                <span className="text-pink-300">Group Dining</span>
                <span className="mx-2 text-purple-500">·</span>
                <span className="tabular-nums">#{groupId}</span>
                <span className="mx-2 text-purple-500">·</span>
                <span>Hosted by {group.host_name || "Unknown"}</span>
              </p>

              <h1 className="font-display text-4xl font-bold uppercase leading-[0.94] sm:text-6xl">
                <SplitCharHeading
                  text={group.restaurant_name || "Group Order"}
                  hoverColor="#f472b6"
                  stagger={0.022}
                />
              </h1>

              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-[0.1em] text-purple-200/80">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Users size={13} className="text-violet-300" />
                  {members.length} members
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <ShoppingBag size={13} className="text-violet-300" />
                  {cart.length} items
                </span>
                <span className="brand-gradient-text-light inline-flex items-center gap-1.5 font-bold tabular-nums">
                  {money(totalAmount)}
                </span>
                {group.budget_limit && (
                  <span className="tabular-nums text-purple-300/65">
                    Budget {money(group.budget_limit)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col items-start gap-1.5 sm:items-end">
              <span
                className={`font-mono text-xs font-semibold uppercase tracking-[0.16em] ${statusDarkTextClass(
                  group.status
                )}`}
              >
                {group.status}
              </span>
              {isHost && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-violet-200">
                  <Crown size={12} className="text-pink-300" />
                  Host
                </span>
              )}
              {group.expires_at && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tabular-nums text-purple-300/60">
                  <Clock size={11} />
                  Expires {new Date(group.expires_at).toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-10">
        <Notice type="success" onClose={() => setMessage("")}>
          {message}
        </Notice>
        <Notice type="error" onClose={() => setError("")}>
          {error}
        </Notice>

        {inviteLink && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-purple-950/15 bg-white px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5 text-sm">
              <Link2 size={15} className="shrink-0 text-violet-700" />
              <span className="font-mono text-xs uppercase tracking-[0.1em] text-[#120722]">
                Invite friends
              </span>
              <span className="hidden truncate font-mono text-xs text-purple-500 md:inline">
                {inviteLink}
              </span>
            </div>

            <button
              onClick={copyInvite}
              className="link-underline inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-700"
            >
              <Copy size={12} />
              Copy link
            </button>
          </div>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.85fr)]">
          {/* LEFT COLUMN */}
          <div className="min-w-0 space-y-6">
            {/* SHARED CART */}
            <Reveal>
              <section className="border border-purple-950/15 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-950/12 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <ShoppingBasket size={17} className="text-violet-700" />
                    <h2 className="font-display text-2xl font-bold uppercase text-[#120722]">
                      Shared Group Cart
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => fetchGroupCart(groupId)}
                      disabled={cartLoading}
                      className="inline-flex h-8 items-center gap-1.5 border border-purple-950/15 px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#120722] transition-colors hover:border-violet-600"
                    >
                      <RefreshCw
                        size={11}
                        className={cartLoading ? "animate-spin" : ""}
                      />
                      Refresh
                    </button>

                    <button
                      onClick={() => setMenuOpen(true)}
                      disabled={!isOpen}
                      className="brand-gradient-hover inline-flex h-8 items-center gap-1 px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-white disabled:opacity-40"
                    >
                      <Plus size={12} />
                      Add dishes
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  {cartLoading && cart.length === 0 ? (
                    <div className="py-10 text-center">
                      <Loader2
                        size={22}
                        className="mx-auto animate-spin text-violet-700"
                      />
                    </div>
                  ) : cart.length === 0 ? (
                    <div className="border border-dashed border-purple-950/20 bg-[#F8F4FF] px-5 py-12 text-center">
                      <ShoppingBag
                        size={24}
                        className="mx-auto mb-2.5 text-purple-400"
                      />
                      <p className="font-display text-xl font-bold uppercase text-[#120722]">
                        Your group cart is empty
                      </p>
                      <p className="mt-1 text-xs text-purple-950/60">
                        Open the restaurant menu and add your favourite dishes.
                      </p>
                      <button
                        onClick={() => setMenuOpen(true)}
                        disabled={!isOpen}
                        className="brand-gradient-hover mt-5 inline-flex h-9 items-center gap-1.5 px-5 text-xs font-semibold uppercase tracking-[0.1em] text-white disabled:opacity-40"
                      >
                        <Utensils size={12} />
                        Browse menu
                      </button>
                    </div>
                  ) : (
                    <div
                      data-lenis-prevent
                      className="max-h-[380px] divide-y divide-purple-950/10 overflow-y-auto pr-1"
                    >
                      {cart.map((item) => (
                        <div
                          key={item.item_id ?? item.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-1"
                        >
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-semibold text-[#120722]">
                              {item.dish_name || item.name || "Dish"}
                            </h3>
                            <p className="mt-0.5 font-mono text-[11px] text-purple-900/55">
                              Added by {item.added_by || `User ${item.user_id}`}
                              <span className="mx-1.5 text-purple-300">·</span>
                              <span className="tabular-nums">
                                {money(item.unit_price)} × {item.quantity}
                              </span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <span className="min-w-[82px] text-right font-mono text-sm font-semibold tabular-nums text-[#120722]">
                              {money(
                                Number(item.unit_price) * Number(item.quantity)
                              )}
                            </span>

                            {item.is_mine && isOpen && (
                              <div className="flex items-center border border-purple-950/20 bg-[#F8F4FF]">
                                <button
                                  onClick={() =>
                                    updateQuantity(item, item.quantity - 1)
                                  }
                                  aria-label="Decrease quantity"
                                  className="flex h-7 w-7 items-center justify-center text-[#120722] hover:bg-purple-200/60"
                                >
                                  <Minus size={11} />
                                </button>
                                <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums text-[#120722]">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() =>
                                    updateQuantity(item, item.quantity + 1)
                                  }
                                  aria-label="Increase quantity"
                                  className="flex h-7 w-7 items-center justify-center text-[#120722] hover:bg-purple-200/60"
                                >
                                  <Plus size={11} />
                                </button>
                              </div>
                            )}

                            {(item.is_mine || isHost) && isOpen && (
                              <button
                                onClick={() => deleteItem(item)}
                                aria-label="Remove item"
                                className="flex h-7 w-7 items-center justify-center border border-purple-950/15 text-purple-400 transition-colors hover:border-pink-500 hover:text-pink-600"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-6 bg-[#0A0512] p-5 text-white">
                    <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.12em] text-purple-200/70">
                      <span>Total items</span>
                      <span className="tabular-nums text-white">
                        {cart.reduce(
                          (sum, item) => sum + Number(item.quantity),
                          0
                        )}
                      </span>
                    </div>

                    <div className="my-3 border-t border-purple-300/15" />

                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-xs uppercase tracking-[0.14em] text-purple-200/80">
                        Group total
                      </span>
                      <span className="brand-gradient-text-light font-mono text-2xl font-bold tabular-nums">
                        {money(totalAmount)}
                      </span>
                    </div>

                    {group.budget_limit && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="tabular-nums text-purple-300/65">
                          Budget: {money(group.budget_limit)}
                        </span>
                        <span
                          className={`tabular-nums ${
                            totalAmount > Number(group.budget_limit)
                              ? "font-semibold text-pink-400"
                              : "text-emerald-400"
                          }`}
                        >
                          {totalAmount > Number(group.budget_limit)
                            ? "Budget exceeded"
                            : `${money(
                                Number(group.budget_limit) - totalAmount
                              )} remaining`}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </Reveal>

            {/* GROUP MEMBERS */}
            <Reveal delay={70}>
              <section className="border border-purple-950/15 bg-white p-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Users size={17} className="text-violet-700" />
                    <h2 className="font-display text-2xl font-bold uppercase text-[#120722]">
                      Group Members
                    </h2>
                  </div>

                  <span className="font-mono text-xs tabular-nums text-purple-900/55">
                    {confirmedCount}/{members.length} CONFIRMED
                  </span>
                </div>

                {members.length === 0 ? (
                  <p className="py-4 text-sm text-purple-900/55">
                    No members found.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {members.map((member) => {
                      const host =
                        Number(member.user_id) === Number(group.host_user_id);

                      return (
                        <div
                          key={member.user_id}
                          className="flex items-center justify-between gap-2 border border-purple-950/10 bg-[#F8F4FF] px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div
                              className={`flex h-8 w-8 shrink-0 items-center justify-center font-mono text-[11px] font-semibold ${
                                host
                                  ? "brand-gradient text-white"
                                  : "bg-[#0A0512] text-purple-200"
                              }`}
                            >
                              {initials(member.name)}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[#120722]">
                                {member.name || `User ${member.user_id}`}
                              </p>
                              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-purple-900/45">
                                {host ? "Host" : "Member"}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] ${
                              member.confirmed
                                ? "text-emerald-700"
                                : "text-pink-600"
                            }`}
                          >
                            {member.confirmed ? (
                              <CircleCheck size={12} />
                            ) : (
                              <Clock size={12} />
                            )}
                            {member.confirmed ? "Done" : "Pending"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-5 h-2 overflow-hidden bg-purple-950/10">
                  <motion.div
                    className="brand-gradient h-full origin-left"
                    initial={{ scaleX: 0 }}
                    animate={{
                      scaleX: members.length ? confirmedCount / members.length : 0,
                    }}
                    transition={PLAYFUL_SPRING}
                  />
                </div>
              </section>
            </Reveal>

            {/* CHECKOUT AND FINAL CONFIRMATION */}
            {isOpen && (
              <Reveal delay={120}>
                <section className="border border-purple-950/15 bg-white">
                  <div className="flex items-center gap-3 border-b border-purple-950/12 px-6 py-4">
                    <ClipboardCheck size={17} className="text-violet-700" />
                    <h2 className="font-display text-2xl font-bold uppercase text-[#120722]">
                      Checkout &amp; Final Confirmation
                    </h2>
                  </div>

                  <div className="p-6">
                    {!group.confirmation_requested && (
                      <div className="border border-purple-950/10 bg-[#F1E9FF] p-5">
                        <p className="font-display text-xl font-bold uppercase text-[#120722]">
                          Ready to finalise the order?
                        </p>
                        <p className="mt-1.5 text-sm leading-6 text-purple-950/70">
                          The host can request final confirmation once everyone
                          has added their items. Every member must confirm
                          before checkout.
                        </p>

                        {isHost ? (
                          <button
                            onClick={requestConfirmation}
                            disabled={loading || cart.length === 0}
                            className="brand-gradient-hover mt-5 flex h-11 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:bg-purple-200 disabled:bg-none disabled:text-purple-900/40"
                          >
                            {loading ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <CheckCircle size={14} />
                            )}
                            {loading
                              ? "Requesting..."
                              : "Request Final Confirmation"}
                          </button>
                        ) : (
                          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-violet-700">
                            Waiting for the host to request confirmation.
                          </p>
                        )}
                      </div>
                    )}

                    {group.confirmation_requested && (
                      <>
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-emerald-300 bg-emerald-50 p-4">
                          <div className="flex items-center gap-3">
                            <CheckCircle
                              size={18}
                              className="text-emerald-600"
                            />
                            <div>
                              <p className="text-sm font-semibold text-emerald-950">
                                Confirmation requested
                              </p>
                              <p className="text-xs text-emerald-800/80">
                                Waiting for every member to confirm.
                              </p>
                            </div>
                          </div>

                          <span className="font-mono text-xs font-semibold tabular-nums text-emerald-800">
                            {confirmedCount}/{members.length} DONE
                          </span>
                        </div>

                        {!allConfirmed && (
                          <button
                            onClick={confirmParticipation}
                            disabled={
                              loading ||
                              members.some(
                                (member) =>
                                  String(member.user_id) ===
                                    String(currentUser.id) && member.confirmed
                              )
                            }
                            className="flex h-11 w-full items-center justify-center gap-2 bg-emerald-600 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {loading ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <CheckCircle size={14} />
                            )}

                            {members.some(
                              (member) =>
                                String(member.user_id) ===
                                  String(currentUser.id) && member.confirmed
                            )
                              ? "You have confirmed"
                              : "Confirm My Participation"}
                          </button>
                        )}

                        {allConfirmed && (
                          <div className="border border-emerald-300 bg-emerald-50 p-5 text-center">
                            <CheckCircle
                              size={22}
                              className="mx-auto mb-1.5 text-emerald-600"
                            />
                            <p className="font-display text-xl font-bold uppercase text-emerald-950">
                              Everyone has confirmed
                            </p>
                            <p className="mt-1 text-xs text-emerald-800">
                              The host can now place the combined order.
                            </p>
                          </div>
                        )}

                        {isHost && allConfirmed && (
                          <div className="mt-5 border border-purple-950/15 p-5">
                            <p className="font-display text-xl font-bold uppercase text-[#120722]">
                              Final checkout
                            </p>
                            <p className="mt-1 text-xs text-purple-900/55">
                              Review the order and provide any additional
                              confirmation required.
                            </p>

                            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-[#120722]">
                              <input
                                type="checkbox"
                                checked={additionalConfirmation}
                                onChange={(e) =>
                                  setAdditionalConfirmation(e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 accent-violet-700"
                              />
                              I provide additional confirmation if required.
                            </label>

                            <button
                              onClick={placeGroupOrder}
                              disabled={loading || !confirmationId}
                              className="brand-gradient-hover mt-5 flex h-12 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:bg-purple-200 disabled:bg-none disabled:text-purple-900/40"
                            >
                              {loading ? (
                                <Loader2 size={15} className="animate-spin" />
                              ) : (
                                <ShoppingBag size={15} />
                              )}
                              {loading
                                ? "Placing order..."
                                : "Place Combined Order"}
                            </button>

                            {!confirmationId && (
                              <p className="mt-2 font-mono text-[11px] text-pink-600">
                                Request a fresh confirmation before placing the
                                order.
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </section>
              </Reveal>
            )}

            {/* COMPLETED ORDER */}
            {isCompleted && (
              <Reveal>
                <section className="border border-emerald-400 bg-white">
                  <div className="flex items-center gap-4 bg-emerald-50 p-6">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-emerald-600 text-white">
                      <PackageCheck size={20} />
                    </div>
                    <div>
                      <h2 className="font-display text-2xl font-bold uppercase text-emerald-950">
                        Order successfully placed
                      </h2>
                      <p className="text-xs text-emerald-800">
                        Your group order is complete. Enjoy your meal!
                      </p>
                    </div>
                  </div>
                  <div className="p-6">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-purple-900/50">
                      Order ID
                    </p>
                    <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#120722]">
                      {group.final_order_id || "Created successfully"}
                    </p>
                  </div>
                </section>
              </Reveal>
            )}
          </div>

          {/* RIGHT COLUMN: GROUP CHAT */}
          <aside className="min-w-0 xl:sticky xl:top-20">
            <section className="flex h-[calc(100vh-140px)] min-h-[540px] max-h-[800px] flex-col border border-purple-950/15 bg-white">
              <div className="flex shrink-0 items-center justify-between border-b border-purple-950/12 bg-[#0A0512] px-5 py-4 text-white">
                <div className="flex items-center gap-3">
                  <MessageCircle size={17} className="text-pink-400" />
                  <div>
                    <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                      Group Chat
                    </h2>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] tabular-nums text-purple-200/65">
                      {members.length} members
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => fetchMessages(groupId)}
                  className="flex h-8 w-8 items-center justify-center border border-purple-300/20 text-purple-200 transition-colors hover:border-pink-400 hover:text-white"
                  title="Refresh chat"
                  aria-label="Refresh chat"
                >
                  <RefreshCw size={12} />
                </button>
              </div>

              <div
                data-lenis-prevent
                className="flex-1 space-y-3 overflow-y-auto bg-[#F8F4FF] p-4"
              >
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <MessageCircle
                      size={24}
                      className="mb-3 text-purple-400"
                    />
                    <p className="font-display text-xl font-bold uppercase text-[#120722]">
                      Quiet table
                    </p>
                    <p className="mt-1 text-xs text-purple-900/55">
                      Send the first message to your group.
                    </p>
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {messages.map((chat) => {
                      const mine =
                        String(chat.user_id) === String(currentUser.id);

                      return (
                        <motion.div
                          key={chat.id}
                          initial={{ opacity: 0, y: 12, scale: 0.92, x: mine ? 14 : -14 }}
                          animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                          transition={BOUNCY_SPRING}
                          className={`flex ${
                            mine ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[88%] px-4 py-3 ${
                              mine
                                ? "brand-gradient text-white"
                                : "border border-purple-950/15 bg-white text-[#120722]"
                            }`}
                          >
                            <p
                              className={`mb-1 font-mono text-[10px] uppercase tracking-[0.12em] ${
                                mine ? "text-purple-100" : "text-violet-700"
                              }`}
                            >
                              {mine ? "You" : chat.sender_name}
                            </p>
                            <p className="break-words text-sm leading-5">
                              {chat.message}
                            </p>
                            <p
                              className={`mt-1.5 text-right font-mono text-[9px] tabular-nums ${
                                mine ? "text-purple-100/75" : "text-purple-400"
                              }`}
                            >
                              {chat.created_at
                                ? new Date(chat.created_at).toLocaleTimeString(
                                    [],
                                    { hour: "2-digit", minute: "2-digit" }
                                  )
                                : ""}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>

              <form
                onSubmit={sendChatMessage}
                className="flex shrink-0 items-center gap-2 border-t border-purple-950/12 bg-white p-3"
              >
                <input
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  placeholder="Message your group..."
                  maxLength={2000}
                  className="min-w-0 flex-1 border border-purple-950/15 bg-[#F8F4FF]/70 px-3.5 py-2.5 text-sm text-[#120722] placeholder:text-purple-400 transition-colors focus:border-violet-600 focus:bg-white focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={!chatMessage.trim() || sendingMessage}
                  aria-label="Send message"
                  className="brand-gradient-hover flex h-10 w-10 shrink-0 items-center justify-center text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {sendingMessage ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Send size={15} />
                  )}
                </button>
              </form>
            </section>
          </aside>
        </div>
      </div>

      {/* RESTAURANT MENU MODAL */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            data-lenis-prevent
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0A0512]/75 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setMenuOpen(false);
            }}
          >
            <motion.section
              initial={{ opacity: 0, scale: 0.9, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={PLAYFUL_SPRING}
              className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden border border-purple-300/30 bg-white shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 bg-[#0A0512] px-6 py-5 text-white">
                <div className="flex min-w-0 items-center gap-3">
                  <ChefHat size={20} className="shrink-0 text-pink-400" />
                  <div className="min-w-0">
                    <h2 className="font-display truncate text-2xl font-bold uppercase tracking-wide text-white">
                      Restaurant Menu
                    </h2>
                    <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200/65">
                      {group.restaurant_name || "Choose your favourite dishes"}
                    </p>
                  </div>
                </div>

                <motion.button
                  whileHover={{ rotate: 90, scale: 1.08 }}
                  whileTap={{ scale: 0.88 }}
                  transition={BOUNCY_SPRING}
                  onClick={() => setMenuOpen(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center border border-purple-300/20 text-purple-200 transition-colors hover:border-pink-400 hover:text-white"
                  aria-label="Close menu"
                >
                  <X size={17} />
                </motion.button>
              </div>

              <div className="shrink-0 border-b border-purple-950/12 bg-[#F8F4FF] px-6 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative min-w-[200px] flex-1">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-500"
                    />
                    <input
                      autoFocus
                      value={dishSearch}
                      onChange={(e) => setDishSearch(e.target.value)}
                      placeholder="Search dishes..."
                      className="h-10 w-full border border-purple-950/15 bg-white pl-10 pr-4 text-sm text-[#120722] placeholder:text-purple-400 focus:border-violet-600 focus:outline-none"
                    />
                  </div>

                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-purple-900/55">
                    {filteredDishes.length}{" "}
                    {filteredDishes.length === 1 ? "dish" : "dishes"}
                  </span>
                </div>
              </div>

              <div
                data-lenis-prevent
                className="min-h-0 flex-1 overflow-y-auto bg-[#F8F4FF] p-5 sm:p-6"
              >
                {menuLoading ? (
                  <div className="py-20 text-center">
                    <Loader2
                      size={24}
                      className="mx-auto animate-spin text-violet-700"
                    />
                  </div>
                ) : filteredDishes.length === 0 ? (
                  <div className="py-20 text-center">
                    <Utensils
                      size={26}
                      className="mx-auto mb-3 text-purple-300"
                    />
                    <p className="font-display text-2xl font-bold uppercase text-[#120722]">
                      No dishes found
                    </p>
                  </div>
                ) : (
                  <div className="grid border-l border-t border-purple-950/12 md:grid-cols-2">
                    {filteredDishes.map((dish) => (
                      <div
                        key={dish.id}
                        className="flex min-w-0 items-center justify-between gap-4 border-b border-r border-purple-950/12 bg-white p-5 transition-colors hover:bg-[#F1E9FF]/40"
                      >
                        <div className="min-w-0">
                          <h3 className="font-display text-xl font-bold uppercase text-[#120722]">
                            {dish.name}
                          </h3>
                          {dish.description && (
                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-purple-950/60">
                              {dish.description}
                            </p>
                          )}
                          <div className="mt-2.5 flex items-center gap-2 font-mono text-sm">
                            <span className="font-semibold tabular-nums text-[#120722]">
                              {money(dish.price)}
                            </span>
                            {!dish.is_available && (
                              <>
                                <span className="text-purple-300">·</span>
                                <span className="text-[10px] uppercase tracking-[0.12em] text-pink-600">
                                  Sold out
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <motion.button
                          whileHover={{ scale: 1.08, y: -1 }}
                          whileTap={{ scale: 0.88 }}
                          transition={PLAYFUL_SPRING}
                          onClick={(e) => addDish(dish, e)}
                          disabled={
                            !dish.is_available || adding === dish.id || !isOpen
                          }
                          className="brand-gradient-hover inline-flex h-9 shrink-0 items-center gap-1 px-4 text-xs font-semibold uppercase tracking-[0.1em] text-white disabled:cursor-not-allowed disabled:bg-purple-200 disabled:bg-none disabled:text-purple-900/40"
                        >
                          {adding === dish.id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <Plus size={12} />
                          )}
                          {adding === dish.id ? "Adding" : "Add"}
                        </motion.button>
                      </div>
                    ))}
                  </div>
                )}

                {!isOpen && (
                  <div className="mt-4 border border-purple-950/15 bg-white p-3 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-purple-900/65">
                    This group is no longer accepting new items.
                  </div>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-purple-950/15 bg-white px-6 py-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-purple-900/50">
                    Current group cart
                  </p>
                  <p className="font-mono text-sm font-bold tabular-nums text-[#120722]">
                    {cart.reduce((sum, item) => sum + Number(item.quantity), 0)}{" "}
                    ITEMS · {money(totalAmount)}
                  </p>
                </div>

                <Magnetic strength={0.18}>
                  <button
                    onClick={() => setMenuOpen(false)}
                    className="brand-gradient-hover h-10 px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white"
                  >
                    Done
                  </button>
                </Magnetic>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import {
  Users, Copy, Plus, ArrowRight, CheckCircle, Trash2, Minus,
  RefreshCw, ShoppingBag, Clock, Send, MessageCircle, ArrowLeft,
  Utensils, Sparkles, Wallet, CalendarClock, Crown, ChefHat,
  ShoppingBasket, CircleCheck, Loader2, Link2, PackageCheck,
  ChevronRight, X, Search, ClipboardCheck
} from "lucide-react";

import { backendAPI } from "../services/api";
import { getRestaurants, getRestaurantMenu } from "../services/restaurantService";

const money = (value) => `₹${Number(value || 0).toFixed(2)}`;

const statusStyle = (status) => {
  if (status === "COMPLETED") return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (status === "OPEN") return "bg-blue-50 text-blue-700 ring-blue-200";
  return "bg-gray-100 text-gray-600 ring-gray-200";
};

const initials = (name = "User") =>
  name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

function Notice({ type = "success", children, onClose }) {
  if (!children) return null;

  const styles = type === "error"
    ? "border-red-200 bg-red-50 text-red-700"
    : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <div className={`mb-4 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}>
      <span>{children}</span>
      <button onClick={onClose} className="shrink-0 opacity-60 hover:opacity-100">
        <X size={16} />
      </button>
    </div>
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

  const allConfirmed = members.length > 0 && members.every((member) => member.confirmed);
  const confirmedCount = members.filter((member) => member.confirmed).length;
  const joinAttemptRef = useRef("");
  const totalAmount = cart.reduce(
    (sum, item) => sum + Number(item.unit_price) * Number(item.quantity), 0
  );

  const inviteLink = group?.invite_code
    ? `${window.location.origin}/group/${group.invite_code}`
    : "";

  const filteredDishes = dishes.filter((dish) =>
    dish.name?.toLowerCase().includes(dishSearch.toLowerCase())
  );

  // AUTHENTICATION
  useEffect(() => {
    const token = localStorage.getItem("twiggy_access_token");

    if (!token) {
      navigate("/login", {
        replace: true,
        state: inviteCode ? {
          from: {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
        } : undefined,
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

  // FETCH GROUPS
  const fetchMyGroups = useCallback(async () => {
    try {
      const response = await backendAPI.get("/group-orders/mine");
      setGroups(response.data.groups || []);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load your group orders.");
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
        setGroup((previous) => previous ? ({
          ...previous,
          confirmation_requested: response.data.confirmation_requested,
        }) : previous);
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

  // INITIALIZE
  useEffect(() => {
    if (!currentUser) return;
   const initialize = async () => {
  try {
    setInitialLoading(true);
    setError("");

    if (inviteCode) {
      // Prevent duplicate join requests in React StrictMode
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

  // FETCH RESTAURANT MENU
  useEffect(() => {
    if (!selectedRestaurantId) return;

    const fetchMenu = async () => {
      try {
        setMenuLoading(true);

        const response = await getRestaurantMenu(selectedRestaurantId);

        setDishes((response.menu || []).map((dish) => ({
          ...dish,
          is_available: dish.available,
        })));
      } catch (err) {
        setError(err.response?.data?.detail || "Unable to load restaurant menu.");
      } finally {
        setMenuLoading(false);
      }
    };

    fetchMenu();
  }, [selectedRestaurantId]);

  // AUTO REFRESH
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

  // OPEN GROUP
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

  // CREATE GROUP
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

      setMessage("Group created successfully!");
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Unable to create group.");
    } finally {
      setLoading(false);
    }
  };

  // INVITE
  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setMessage("Invite link copied!");
    } catch {
      setError("Unable to copy invite link.");
    }
  };

  // RESET CONFIRMATION AFTER CART CHANGES
  const resetFrontendConfirmation = () => {
    setConfirmationId("");
    setAdditionalConfirmation(false);

    setGroup((previous) => previous ? ({
      ...previous,
      confirmation_requested: false,
    }) : previous);
  };

  // ADD DISH
  const addDish = async (dish) => {
    try {
      setAdding(dish.id);
      setError("");
      setMessage("");

      await backendAPI.post(`/group-orders/${groupId}/items`, {
        dish_id: dish.id,
        quantity: 1,
      });

      resetFrontendConfirmation();

      setMessage(`${dish.name} added to the group cart.`);
      await fetchGroupCart(groupId);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to add dish.");
    } finally {
      setAdding(null);
    }
  };

  // UPDATE QUANTITY
  const updateQuantity = async (item, quantity) => {
    const itemId = item.item_id ?? item.id;

    if (!itemId) return setError("Invalid cart item.");
    if (quantity < 1) return deleteItem(item);

    try {
      setError("");

      await backendAPI.patch(
        `/group-orders/${groupId}/items/${itemId}`,
        { quantity }
      );

      resetFrontendConfirmation();
      await fetchGroupCart(groupId);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to update quantity.");
    }
  };

  // DELETE ITEM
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

  // CHAT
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

  // REQUEST FINAL CONFIRMATION
  const requestConfirmation = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await backendAPI.post(`/group-orders/${groupId}/preview`);

      setConfirmationId(response.data.confirmation_id || "");
      setAdditionalConfirmation(false);

      setGroup((previous) => previous ? ({
        ...previous,
        confirmation_requested: true,
      }) : previous);

      setMessage("Confirmation requested. Every member must confirm.");

      await fetchGroupCart(groupId);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to request confirmation.");
    } finally {
      setLoading(false);
    }
  };

  // CONFIRM PARTICIPATION
  const confirmParticipation = async () => {
    try {
      setLoading(true);
      setError("");

      await backendAPI.post(`/group-orders/${groupId}/confirm`);

      setMessage("Your confirmation has been recorded.");

      await fetchGroupCart(groupId);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to confirm participation.");
    } finally {
      setLoading(false);
    }
  };

  // PLACE GROUP ORDER
  const placeGroupOrder = async () => {
    if (!confirmationId) {
      setError("Request final confirmation again before placing the order.");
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

      setGroup((previous) => previous ? ({
        ...previous,
        status: "COMPLETED",
        final_order_id: orderId,
      }) : previous);

      setConfirmationId("");

      setMessage(`Group order placed successfully! Order ID: ${orderId ?? "Created"}`);

      await fetchGroupDetails(groupId);
      await fetchGroupCart(groupId);
      await fetchMyGroups();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to place group order.");
    } finally {
      setLoading(false);
    }
  };

  // BACK TO GROUP LIST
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

  // LOADING SCREEN
  if (initialLoading || !currentUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f7]">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
            <Loader2 size={28} className="animate-spin" />
          </div>
          <p className="font-semibold text-gray-800">Preparing your table...</p>
          <p className="mt-1 text-sm text-gray-500">Loading your group orders</p>
        </div>
      </div>
    );
  }

  // GROUP LIST / CREATE
  if (!group) {
    return (
      <main className="min-h-screen bg-[#faf9f7] pb-16">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">

          <div className="relative mb-9 overflow-hidden rounded-3xl bg-[#211b18] px-7 py-9 text-white shadow-xl sm:px-10 sm:py-12">
            <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 right-1/4 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />

            <div className="relative z-10 max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-orange-200">
                <Sparkles size={14} /> GOOD FOOD, BETTER TOGETHER
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Group orders, <span className="text-orange-400">made easy.</span>
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-gray-300 sm:text-base">
                Bring everyone to one table. Pick a restaurant, add your favourites,
                and enjoy one shared order.
              </p>

              <div className="mt-6 flex flex-wrap gap-5 text-sm text-gray-300">
                <span className="flex items-center gap-2">
                  <Users size={16} className="text-orange-400" /> Order with friends
                </span>
                <span className="flex items-center gap-2">
                  <ShoppingBag size={16} className="text-orange-400" /> One shared cart
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-orange-400" /> Easy checkout
                </span>
              </div>
            </div>

            <div className="absolute bottom-0 right-8 hidden opacity-20 sm:block">
              <Utensils size={150} strokeWidth={0.8} />
            </div>
          </div>

          <Notice type="success" onClose={() => setMessage("")}>{message}</Notice>
          <Notice type="error" onClose={() => setError("")}>{error}</Notice>

          <div className="grid items-start gap-7 lg:grid-cols-[0.9fr_1.1fr]">

            {/* CREATE GROUP */}
            <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
              <div className="mb-6">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                  <Plus size={24} />
                </div>
                <h2 className="text-xl font-bold text-gray-900">Start a new group</h2>
                <p className="mt-1 text-sm text-gray-500">Set up your group and invite everyone.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Choose restaurant
                  </label>
                  <select
                    value={restaurantId}
                    onChange={(e) => setRestaurantId(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100"
                  >
                    <option value="">Select a restaurant</option>
                    {restaurants.map((restaurant) => (
                      <option
                        key={restaurant.id}
                        value={restaurant.id}
                        disabled={!restaurant.is_open}
                      >
                        {restaurant.name}{!restaurant.is_open ? " (Closed)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Group budget <span className="font-normal text-gray-400">(optional)</span>
                  </label>
                  <div className="relative">
                    <Wallet className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="number"
                      min="1"
                      placeholder="Enter budget in ₹"
                      value={budgetLimit}
                      onChange={(e) => setBudgetLimit(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Group expiry
                  </label>
                  <div className="relative">
                    <CalendarClock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <select
                      value={expiryHours}
                      onChange={(e) => setExpiryHours(e.target.value)}
                      className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100"
                    >
                      {[1, 2, 3, 4, 6, 12, 24].map((hours) => (
                        <option key={hours} value={hours}>
                          Expires in {hours} hours
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <button
                onClick={createGroup}
                disabled={loading || !restaurantId}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                {loading ? "Creating your group..." : "Create Group"}
              </button>

              <p className="mt-3 text-center text-xs text-gray-400">
                You can invite members after creating your group.
              </p>
            </section>

            {/* YOUR GROUPS */}
            <section>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Your groups</h2>
                  <p className="mt-1 text-sm text-gray-500">Pick up where you left off.</p>
                </div>

                <button
                  onClick={fetchMyGroups}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-orange-200 hover:text-orange-600"
                >
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>

              {groups.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-orange-400">
                    <Users size={30} />
                  </div>
                  <h3 className="font-bold text-gray-800">No group orders yet</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-gray-500">
                    Your group orders will appear here. Start one and invite your friends!
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {groups.map((item) => (
                    <div
                      key={item.id}
                      className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                            <Utensils size={22} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate font-bold text-gray-900">
                              {item.restaurant_name || "Group Order"}
                            </h3>
                            <p className="mt-1 text-xs text-gray-400">Group #{item.id}</p>
                          </div>
                        </div>

                        <span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold ring-1 ${statusStyle(item.status)}`}>
                          {item.status}
                        </span>
                      </div>

                      <div className="my-4 grid grid-cols-3 divide-x divide-gray-100 rounded-xl bg-gray-50 py-3">
                        <div className="text-center">
                          <p className="text-lg font-extrabold text-gray-900">
                            {item.members?.length || 0}
                          </p>
                          <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                            Members
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-extrabold text-gray-900">
                            {item.item_count ?? 0}
                          </p>
                          <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                            Items
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-extrabold text-gray-900">
                            {money(item.total_amount)}
                          </p>
                          <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                            Total
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-gray-500">
                          Hosted by{" "}
                          <span className="font-semibold text-gray-700">
                            {item.host_name || "Unknown"}
                          </span>
                        </p>

                        <button
                          onClick={() => openGroup(item.id)}
                          disabled={loading}
                          className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
                        >
                          Open Group <ArrowRight size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    );
  }

  // GROUP DASHBOARD
  return (
    <main className="min-h-screen bg-[#f7f7f5]">
      <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8">

        {/* TOP BAR */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={backToGroups}
            className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-orange-600"
          >
            <ArrowLeft size={17} /> All Group Orders
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {inviteLink && (
              <button
                onClick={copyInvite}
                className="flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-bold text-orange-600 hover:bg-orange-50"
              >
                <Copy size={16} /> Invite members
              </button>
            )}

            <button
              onClick={() => setMenuOpen(true)}
              disabled={!isOpen}
              className="flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-orange-600/20 transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Utensils size={17} /> Open Restaurant Menu
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* RESTAURANT DETAILS */}
        <section className="relative mb-5 overflow-hidden rounded-2xl bg-[#211b18] p-5 text-white shadow-lg sm:p-7">
          <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl" />

          <div className="relative flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-300">
                <Utensils size={14} /> Group dining
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {group.restaurant_name || "Group Order"}
              </h1>

              <p className="mt-2 text-sm text-gray-300">
                Group #{groupId}
                <span className="mx-2 text-gray-600">•</span>
                Hosted by {group.host_name || "Unknown"}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs text-gray-200">
                  <Users size={14} /> {members.length} Members
                </span>
                <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs text-gray-200">
                  <ShoppingBag size={14} /> {cart.length} Cart Items
                </span>
                <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs text-gray-200">
                  <Wallet size={14} /> {money(totalAmount)}
                </span>
                {group.budget_limit && (
                  <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs text-gray-200">
                    <ClipboardCheck size={14} /> Budget: {money(group.budget_limit)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <span className={`rounded-full px-4 py-2 text-xs font-bold ring-1 ${statusStyle(group.status)}`}>
                {group.status}
              </span>

              {isHost && (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-orange-200">
                  <Crown size={14} /> You are the host
                </span>
              )}

              {group.expires_at && (
                <span className="flex items-center gap-1.5 text-xs text-gray-400">
                  <Clock size={13} />
                  Expires: {new Date(group.expires_at).toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </section>

        <Notice type="success" onClose={() => setMessage("")}>{message}</Notice>
        <Notice type="error" onClose={() => setError("")}>{error}</Notice>

        {/* INVITE STRIP */}
        {inviteLink && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3">
            <div className="flex items-center gap-2 text-sm">
              <Link2 size={17} className="shrink-0 text-orange-600" />
              <span className="font-semibold text-orange-950">
                Invite friends to this group
              </span>
              <span className="hidden text-xs text-orange-800/70 sm:inline">
                They need an account to join.
              </span>
            </div>

            <button
              onClick={copyInvite}
              className="flex items-center gap-2 text-xs font-bold text-orange-700 hover:text-orange-900"
            >
              <Copy size={14} /> Copy link
            </button>
          </div>
        )}

        {/* MAIN TWO-COLUMN LAYOUT */}
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.85fr)]">

          {/* LEFT COLUMN */}
          <div className="min-w-0 space-y-5">

            {/* SHARED CART */}
            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <ShoppingBasket size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-gray-900">Shared Group Cart</h2>
                    <p className="text-xs text-gray-500">Everyone's selections in one place</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => fetchGroupCart(groupId)}
                    disabled={cartLoading}
                    className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:border-orange-200 hover:text-orange-600"
                  >
                    <RefreshCw size={13} className={cartLoading ? "animate-spin" : ""} />
                    Refresh
                  </button>

                  <button
                    onClick={() => setMenuOpen(true)}
                    disabled={!isOpen}
                    className="flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-40"
                  >
                    <Plus size={14} /> Add dishes
                  </button>
                </div>
              </div>

              <div className="p-5">
                {cartLoading && cart.length === 0 ? (
                  <div className="py-10 text-center">
                    <Loader2 size={25} className="mx-auto animate-spin text-orange-500" />
                    <p className="mt-2 text-sm text-gray-500">Loading shared cart...</p>
                  </div>
                ) : cart.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-5 py-9 text-center">
                    <ShoppingBag size={30} className="mx-auto mb-3 text-orange-400" />
                    <p className="font-bold text-gray-800">Your group cart is empty</p>
                    <p className="mt-1 text-xs text-gray-500">
                      Open the restaurant menu and add your favourite dishes.
                    </p>
                    <button
                      onClick={() => setMenuOpen(true)}
                      disabled={!isOpen}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-40"
                    >
                      <Utensils size={14} /> Browse menu
                    </button>
                  </div>
                ) : (
                  <div className="max-h-[390px] space-y-3 overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div
                        key={item.item_id ?? item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-4 transition hover:border-orange-200"
                      >
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-gray-900">
                            {item.dish_name || item.name || "Dish"}
                          </h3>
                          <p className="mt-1 text-xs text-gray-400">
                            Added by {item.added_by || `User ${item.user_id}`}
                          </p>
                          <p className="mt-2 text-xs text-gray-500">
                            {money(item.unit_price)} × {item.quantity}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="min-w-[75px] text-right font-extrabold text-gray-900">
                            {money(Number(item.unit_price) * Number(item.quantity))}
                          </span>

                          {item.is_mine && isOpen && (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => updateQuantity(item, item.quantity - 1)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:border-orange-300 hover:text-orange-600"
                              >
                                <Minus size={13} />
                              </button>

                              <span className="w-5 text-center text-sm font-bold">
                                {item.quantity}
                              </span>

                              <button
                                onClick={() => updateQuantity(item, item.quantity + 1)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:border-orange-300 hover:text-orange-600"
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          )}

                          {(item.is_mine || isHost) && isOpen && (
                            <button
                              onClick={() => deleteItem(item)}
                              className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg border border-red-100 text-red-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* CART TOTAL */}
                <div className="mt-4 rounded-xl bg-[#211b18] p-4 text-white">
                  <div className="flex items-center justify-between text-sm text-gray-300">
                    <span>Total items</span>
                    <span>
                      {cart.reduce((sum, item) => sum + Number(item.quantity), 0)}
                    </span>
                  </div>

                  <div className="my-3 border-t border-white/10" />

                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Group total</span>
                    <span className="text-2xl font-extrabold text-orange-400">
                      {money(totalAmount)}
                    </span>
                  </div>

                  {group.budget_limit && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-gray-400">
                        Budget: {money(group.budget_limit)}
                      </span>
                      <span className={totalAmount > Number(group.budget_limit) ? "font-bold text-red-300" : "text-emerald-300"}>
                        {totalAmount > Number(group.budget_limit)
                          ? "Budget exceeded"
                          : `${money(Number(group.budget_limit) - totalAmount)} remaining`}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* GROUP MEMBERS */}
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <Users size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-gray-900">Group Members</h2>
                    <p className="text-xs text-gray-500">Who's ordering with you</p>
                  </div>
                </div>

                <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-600">
                  {members.length} members
                </span>
              </div>

              {members.length === 0 ? (
                <p className="py-5 text-sm text-gray-500">No members found.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {members.map((member) => {
                    const host = Number(member.user_id) === Number(group.host_user_id);

                    return (
                      <div
                        key={member.user_id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${host ? "bg-orange-100 text-orange-700" : "bg-gray-200 text-gray-600"}`}>
                            {initials(member.name)}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-gray-800">
                              {member.name || `User ${member.user_id}`}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              {host ? "Host" : "Group member"}
                            </p>
                          </div>
                        </div>

                        <span className={`flex shrink-0 items-center gap-1 text-[10px] font-bold ${member.confirmed ? "text-emerald-600" : "text-amber-600"}`}>
                          {member.confirmed ? <CircleCheck size={13} /> : <Clock size={13} />}
                          {member.confirmed ? "Confirmed" : "Pending"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="font-medium text-gray-500">Confirmation progress</span>
                <span className="font-extrabold text-gray-800">
                  {confirmedCount}/{members.length}
                </span>
              </div>

              <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{
                    width: `${members.length ? (confirmedCount / members.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </section>

            {/* CHECKOUT AND FINAL CONFIRMATION */}
            {isOpen && (
              <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <ClipboardCheck size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-gray-900">
                      Checkout & Final Confirmation
                    </h2>
                    <p className="text-xs text-gray-500">
                      Review the shared order before placing it
                    </p>
                  </div>
                </div>

                <div className="p-5">
                  {!group.confirmation_requested && (
                    <div className="rounded-xl bg-orange-50 p-4">
                      <p className="font-bold text-orange-950">
                        Ready to finalise the order?
                      </p>
                      <p className="mt-1 text-xs leading-5 text-orange-800/80">
                        The host can request final confirmation once everyone has added
                        their items. Every member must confirm before checkout.
                      </p>

                      {isHost ? (
                        <button
                          onClick={requestConfirmation}
                          disabled={loading || cart.length === 0}
                          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3 text-sm font-bold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                        >
                          {loading
                            ? <Loader2 size={17} className="animate-spin" />
                            : <CheckCircle size={17} />}
                          {loading ? "Requesting..." : "Request Final Confirmation"}
                        </button>
                      ) : (
                        <p className="mt-4 text-xs font-semibold text-orange-700">
                          Waiting for the host to request final confirmation.
                        </p>
                      )}
                    </div>
                  )}

                  {group.confirmation_requested && (
                    <>
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-4">
                        <div className="flex items-center gap-3">
                          <CheckCircle size={22} className="text-emerald-600" />
                          <div>
                            <p className="font-bold text-emerald-900">
                              Confirmation requested
                            </p>
                            <p className="text-xs text-emerald-700">
                              Waiting for every member to confirm.
                            </p>
                          </div>
                        </div>

                        <span className="rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-emerald-700">
                          {confirmedCount}/{members.length} done
                        </span>
                      </div>

                      {!allConfirmed && (
                        <button
                          onClick={confirmParticipation}
                          disabled={
                            loading ||
                            members.some(
                              (member) =>
                                String(member.user_id) === String(currentUser.id) &&
                                member.confirmed
                            )
                          }
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {loading
                            ? <Loader2 size={17} className="animate-spin" />
                            : <CheckCircle size={17} />}

                          {members.some(
                            (member) =>
                              String(member.user_id) === String(currentUser.id) &&
                              member.confirmed
                          )
                            ? "You have confirmed"
                            : "Confirm My Participation"}
                        </button>
                      )}

                      {allConfirmed && (
                        <div className="rounded-xl bg-emerald-50 p-4 text-center">
                          <CheckCircle size={28} className="mx-auto mb-2 text-emerald-600" />
                          <p className="font-bold text-emerald-800">
                            Everyone has confirmed!
                          </p>
                          <p className="mt-1 text-xs text-emerald-700">
                            The host can now place the combined order.
                          </p>
                        </div>
                      )}

                      {isHost && allConfirmed && (
                        <div className="mt-4 rounded-xl border border-gray-200 p-4">
                          <p className="font-bold text-gray-900">Final checkout</p>
                          <p className="mt-1 text-xs text-gray-500">
                            Review the order and provide any additional confirmation required.
                          </p>

                          <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-gray-700">
                            <input
                              type="checkbox"
                              checked={additionalConfirmation}
                              onChange={(e) => setAdditionalConfirmation(e.target.checked)}
                              className="mt-0.5 h-4 w-4 accent-orange-600"
                            />
                            I provide additional confirmation if required.
                          </label>

                          <button
                            onClick={placeGroupOrder}
                            disabled={loading || !confirmationId}
                            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3.5 text-sm font-bold text-white hover:bg-orange-700 disabled:bg-gray-300"
                          >
                            {loading
                              ? <Loader2 size={17} className="animate-spin" />
                              : <ShoppingBag size={17} />}
                            {loading ? "Placing order..." : "Place Combined Order"}
                          </button>

                          {!confirmationId && (
                            <p className="mt-2 text-xs text-amber-600">
                              Request a fresh checkout confirmation before placing the order.
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>
            )}

            {/* COMPLETED ORDER */}
            {isCompleted && (
              <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
                <div className="flex items-center gap-4 bg-emerald-50 p-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                    <PackageCheck size={26} />
                  </div>
                  <div>
                    <h2 className="font-extrabold text-emerald-900">
                      Order successfully placed!
                    </h2>
                    <p className="mt-1 text-xs text-emerald-700">
                      Your group order is complete. Enjoy your meal!
                    </p>
                  </div>
                </div>

                <div className="p-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Order ID
                  </p>
                  <p className="mt-1 font-bold text-gray-900">
                    {group.final_order_id || "Created successfully"}
                  </p>
                  <p className="mt-3 text-xs text-gray-500">
                    This group's cart, members and chat remain available in your group history.
                  </p>
                </div>
              </section>
            )}
          </div>

          {/* RIGHT COLUMN: GROUP CHAT */}
          <aside className="min-w-0 xl:sticky xl:top-5">
            <section className="flex h-[calc(100vh-150px)] min-h-[560px] max-h-[850px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

              <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <MessageCircle size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-gray-900">Group Chat</h2>
                    <p className="text-xs text-gray-500">
                      {members.length} people in this conversation
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => fetchMessages(groupId)}
                  className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:border-orange-200 hover:text-orange-600"
                  title="Refresh chat"
                >
                  <RefreshCw size={14} />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#faf9f7] p-4">
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-orange-400 shadow-sm">
                      <MessageCircle size={26} />
                    </div>
                    <p className="font-bold text-gray-800">It's quiet in here!</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Send the first message to your group.
                    </p>
                  </div>
                ) : (
                  messages.map((chat) => {
                    const mine = String(chat.user_id) === String(currentUser.id);

                    return (
                      <div
                        key={chat.id}
                        className={`flex ${mine ? "justify-end" : "justify-start"}`}
                      >
                        <div className={`max-w-[90%] rounded-2xl px-4 py-3 ${mine
                          ? "rounded-br-sm bg-orange-600 text-white"
                          : "rounded-bl-sm border border-gray-100 bg-white text-gray-800 shadow-sm"
                        }`}>
                          <p className={`mb-1 text-[10px] font-bold ${mine ? "text-orange-100" : "text-orange-600"}`}>
                            {mine ? "You" : chat.sender_name}
                          </p>

                          <p className="break-words text-sm leading-5">
                            {chat.message}
                          </p>

                          <p className={`mt-1.5 text-right text-[9px] ${mine ? "text-orange-100/80" : "text-gray-400"}`}>
                            {chat.created_at
                              ? new Date(chat.created_at).toLocaleString()
                              : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={sendChatMessage}
                className="flex shrink-0 items-center gap-2 border-t border-gray-100 bg-white p-3"
              >
                <input
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  placeholder="Message your group..."
                  maxLength={2000}
                  className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:bg-white"
                />

                <button
                  type="submit"
                  disabled={!chatMessage.trim() || sendingMessage}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {sendingMessage
                    ? <Loader2 size={17} className="animate-spin" />
                    : <Send size={17} />}
                </button>
              </form>
            </section>
          </aside>
        </div>
      </div>

      {/* RESTAURANT MENU POPUP */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false);
          }}
        >
          <section className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* MODAL HEADER */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 bg-white px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <ChefHat size={22} />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-extrabold text-gray-900">
                    Restaurant Menu
                  </h2>
                  <p className="truncate text-xs text-gray-500">
                    {group.restaurant_name || "Choose your favourite dishes"}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setMenuOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition hover:bg-red-50 hover:text-red-600"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            {/* MENU SEARCH */}
            <div className="shrink-0 border-b border-gray-100 bg-gray-50 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative min-w-[200px] flex-1">
                  <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    autoFocus
                    value={dishSearch}
                    onChange={(e) => setDishSearch(e.target.value)}
                    placeholder="Search dishes..."
                    className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </div>

                <span className="rounded-lg bg-orange-100 px-3 py-2 text-xs font-bold text-orange-700">
                  {filteredDishes.length} dishes
                </span>
              </div>
            </div>

            {/* MENU CONTENT */}
            <div className="min-h-0 flex-1 overflow-y-auto bg-[#faf9f7] p-4 sm:p-6">
              {menuLoading ? (
                <div className="py-20 text-center">
                  <Loader2 size={30} className="mx-auto animate-spin text-orange-500" />
                  <p className="mt-3 text-sm text-gray-500">
                    Loading restaurant menu...
                  </p>
                </div>
              ) : filteredDishes.length === 0 ? (
                <div className="py-20 text-center">
                  <Utensils size={32} className="mx-auto mb-3 text-gray-300" />
                  <p className="font-bold text-gray-700">No dishes found</p>
                  <p className="mt-1 text-xs text-gray-400">Try another search.</p>
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {filteredDishes.map((dish) => (
                    <div
                      key={dish.id}
                      className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-4 transition hover:border-orange-200 hover:shadow-sm"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
                          <Utensils size={18} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="font-bold text-gray-900">{dish.name}</h3>

                          {dish.description && (
                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">
                              {dish.description}
                            </p>
                          )}

                          <p className="mt-2 font-extrabold text-gray-900">
                            {money(dish.price)}
                          </p>

                          {!dish.is_available && (
                            <span className="mt-1 inline-block text-[10px] font-semibold text-red-500">
                              Currently unavailable
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => addDish(dish)}
                        disabled={!dish.is_available || adding === dish.id || !isOpen}
                        className="flex shrink-0 items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
                      >
                        {adding === dish.id
                          ? <Loader2 size={14} className="animate-spin" />
                          : <Plus size={14} />}
                        {adding === dish.id ? "Adding" : "Add"}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {!isOpen && (
                <div className="mt-4 rounded-xl bg-gray-100 p-3 text-center text-xs font-semibold text-gray-500">
                  This group is no longer accepting new items.
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-white px-5 py-3 sm:px-6">
              <div>
                <p className="text-xs text-gray-500">Current group cart</p>
                <p className="font-extrabold text-gray-900">
                  {cart.reduce((sum, item) => sum + Number(item.quantity), 0)} items · {money(totalAmount)}
                </p>
              </div>

              <button
                onClick={() => setMenuOpen(false)}
                className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-gray-700"
              >
                Done
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

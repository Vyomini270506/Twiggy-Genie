
import { useState } from "react";
import { useParams } from "react-router-dom";
import { Users, Copy, Plus, ArrowRight, CheckCircle } from "lucide-react";
import { backendAPI } from "../services/api";

export default function GroupOrders() {
  const { inviteCode } = useParams();

  const [restaurantId, setRestaurantId] = useState("");
  const [budgetLimit, setBudgetLimit] = useState("");
  const [expiryHours, setExpiryHours] = useState(2);

  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isJoining = Boolean(inviteCode);

  const createGroup = async () => {
    if (!restaurantId.trim()) {
      setError("Please enter a restaurant ID.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await backendAPI.post("/group-orders/", {
        restaurant_id: restaurantId.trim(),
        budget_limit: budgetLimit ? Number(budgetLimit) : null,
        expiry_hours: Number(expiryHours),
      });

      setGroup(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to create group order."
      );
    } finally {
      setLoading(false);
    }
  };

  const joinGroup = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await backendAPI.post(
        `/group-orders/join/${inviteCode}`
      );

      setGroup(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to join this group."
      );
    } finally {
      setLoading(false);
    }
  };

  const inviteLink = group?.invite_link ||
    (group?.invite_code
      ? `${window.location.origin}/group/${group.invite_code}`
      : "");

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
    } catch {
      setError("Unable to copy invite link.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100">
            <Users className="h-8 w-8 text-orange-600" />
          </div>

          <h1 className="text-3xl font-bold text-gray-900">
            Group Ordering
          </h1>

          <p className="mt-2 text-gray-500">
            Good food tastes better together.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

          {group ? (
            <div>
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle size={22} />
                <h2 className="text-xl font-semibold">
                  {isJoining ? "Successfully joined!" : "Group created!"}
                </h2>
              </div>

              <p className="mt-4 text-sm text-gray-600">
                Group ID: <strong>{group.group_id}</strong>
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Restaurant ID: <strong>{group.restaurant_id}</strong>
              </p>

              {inviteLink && (
                <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4">
                  <p className="font-semibold text-green-800">
                    Invite your friends
                  </p>

                  <div className="mt-3 flex gap-2">
                    <input
                      readOnly
                      value={inviteLink}
                      className="min-w-0 flex-1 rounded-lg border bg-white px-3 py-2 text-sm"
                    />

                    <button
                      onClick={copyInvite}
                      className="rounded-lg bg-green-700 px-4 text-white"
                    >
                      <Copy size={18} />
                    </button>
                  </div>
                </div>
              )}

              <p className="mt-5 text-sm text-gray-500">
                Next, you can add dishes to your shared group cart.
              </p>
            </div>
          ) : isJoining ? (
            <>
              <h2 className="text-xl font-semibold">
                Join a group order
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                You've been invited to join a group order.
              </p>

              <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm">
                Invite code: <strong>{inviteCode}</strong>
              </p>

              <button
                onClick={joinGroup}
                disabled={loading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                {loading ? "Joining..." : "Join Group"}
                <ArrowRight size={18} />
              </button>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold">
                Start a group order
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Create a shared order and invite your friends to add their
                favourite dishes.
              </p>

              <div className="mt-6 space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Restaurant ID
                  </label>
                  <input
                    value={restaurantId}
                    onChange={(e) => setRestaurantId(e.target.value)}
                    placeholder="Enter restaurant ID"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Group budget limit (optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={budgetLimit}
                    onChange={(e) => setBudgetLimit(e.target.value)}
                    placeholder="e.g. 1000"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Group expiry
                  </label>
                  <select
                    value={expiryHours}
                    onChange={(e) => setExpiryHours(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                  >
                    {[1, 2, 3, 4, 6, 12, 24].map((hours) => (
                      <option key={hours} value={hours}>
                        {hours} {hours === 1 ? "hour" : "hours"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                onClick={createGroup}
                disabled={loading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                <Plus size={18} />
                {loading ? "Creating..." : "Create Group Order"}
              </button>
            </>
          )}

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

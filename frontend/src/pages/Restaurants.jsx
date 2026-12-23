
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, MapPin, Star, Clock } from "lucide-react";
import {
  getRestaurants,
  searchRestaurants,
} from "../services/restaurantService"

export default function Restaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cuisine, setCuisine] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [search, setSearch] = useState("");

  // Fetch restaurants from the actual backend
  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      setError("");

      const data =
        cuisine || onlyOpen
          ? await searchRestaurants({
              cuisine: cuisine || undefined,
              only_open: onlyOpen || undefined,
            })
          : await getRestaurants();

      setRestaurants(data);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        "Could not load restaurants. Check whether the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [cuisine, onlyOpen]);

  // Local name search
  const filteredRestaurants = restaurants.filter((restaurant) =>
    restaurant.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="max-w-7xl mx-auto px-8 py-12">

      <div className="mb-10">
        <p className="text-orange-500 font-semibold mb-2">
          DISCOVER FOOD
        </p>

        <h1 className="text-4xl font-bold text-gray-900">
          Restaurants near you
        </h1>

        <p className="text-gray-500 mt-2">
          Explore restaurants and find your next favourite meal.
        </p>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-10">

        <div className="flex items-center border rounded-xl px-4 flex-1">
          <Search className="text-gray-400" size={20} />

          <input
            type="text"
            placeholder="Search restaurants..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full p-4 outline-none"
          />
        </div>

        <select
          value={cuisine}
          onChange={(e) => setCuisine(e.target.value)}
          className="border rounded-xl px-4 py-3"
        >
          <option value="">All cuisines</option>
          <option value="Indian">Indian</option>
          <option value="Chinese">Chinese</option>
          <option value="Italian">Italian</option>
          <option value="Mexican">Mexican</option>
          <option value="South Indian">South Indian</option>
        </select>

        <label className="flex items-center gap-2 border rounded-xl px-4 py-3">
          <input
            type="checkbox"
            checked={onlyOpen}
            onChange={(e) => setOnlyOpen(e.target.checked)}
          />
          Open now
        </label>

      </div>

      {/* Restaurant results */}
      {loading ? (
        <p className="text-gray-500">Loading restaurants...</p>
      ) : error ? (
        <div className="text-red-500">
          {error}
          <button
            onClick={fetchRestaurants}
            className="ml-3 underline"
          >
            Retry
          </button>
        </div>
      ) : filteredRestaurants.length === 0 ? (
        <p className="text-gray-500">
          No restaurants found.
        </p>
      ) : (

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">

          {filteredRestaurants.map((restaurant) => (

            <Link
              to={`/restaurants/${restaurant.id}`}
              key={restaurant.id}
              className="border rounded-2xl p-6 hover:shadow-lg transition"
            >

              <div className="flex justify-between items-start mb-5">

                <div className="bg-orange-100 text-orange-600 p-4 rounded-xl">
                  <MapPin size={25} />
                </div>

                <span
                  className={`text-xs font-semibold px-3 py-2 rounded-full ${
                    restaurant.is_open
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {restaurant.is_open ? "Open" : "Closed"}
                </span>

              </div>

              <h2 className="text-xl font-bold mb-2">
                {restaurant.name}
              </h2>

              <p className="text-gray-500 text-sm mb-4">
                {restaurant.cuisine}
              </p>

              <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                <MapPin size={15} />
                {restaurant.address}
              </div>

              <div className="flex items-center justify-between mt-5">

                <span className="flex items-center gap-1 text-sm font-medium">
                  <Star size={16} className="text-yellow-500" />
                  {restaurant.rating ?? "N/A"}
                </span>

                <span className="text-orange-500 font-semibold text-sm">
                  View Menu →
                </span>

              </div>

            </Link>

          ))}

        </div>
      )}

    </main>
  );
}

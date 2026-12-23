
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Star, Plus, Leaf, ShoppingCart } from "lucide-react";

import {
  getRestaurant,
  getRestaurantMenu,
} from "../services/restaurantService";

import { addToCart } from "../services/cartService";

export default function RestaurantDetails() {
  const { restaurantId } = useParams();

  const [restaurant, setRestaurant] = useState(null);
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const [restaurantData, menuData] = await Promise.all([
          getRestaurant(restaurantId),
          getRestaurantMenu(restaurantId),
        ]);

        setRestaurant(restaurantData);

        // Backend returns the availability field as "available"
        setDishes(
          (menuData.menu || []).map((dish) => ({
            ...dish,
            is_available: dish.available,
          }))
        );

      } catch (err) {
        console.error(err);
        setError(
          err.response?.data?.detail ||
          err.message ||
          "Unable to load restaurant menu."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [restaurantId]);

  const handleAddToCart = async (dish) => {
    try {
      setAdding(dish.id);
      setMessage("");
      setError("");

      await addToCart(dish.id, 1);

      setMessage(`${dish.name} added to your cart!`);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Could not add item to cart."
      );
    } finally {
      setAdding(null);
    }
  };

  if (loading) {
    return <div className="p-10 text-center">Loading menu...</div>;
  }

  if (error && !restaurant) {
    return <div className="p-10 text-red-500">{error}</div>;
  }

  if (!restaurant) {
    return <div className="p-10">Restaurant not found.</div>;
  }

  return (
    <main className="max-w-7xl mx-auto px-8 py-10">

      <Link
        to="/restaurants"
        className="flex items-center gap-2 text-gray-500 hover:text-orange-500 mb-8"
      >
        <ArrowLeft size={18} />
        Back to restaurants
      </Link>

      {/* Restaurant information */}
      <div className="border rounded-2xl p-8 mb-10">
        <div className="flex flex-col md:flex-row justify-between gap-6">

          <div>
            <h1 className="text-3xl font-bold mb-3">
              {restaurant.name}
            </h1>

            <p className="text-gray-500 mb-4">
              {restaurant.cuisine}
            </p>

            <p className="text-gray-500">
              {restaurant.address}
            </p>
          </div>

          <div className="flex gap-5">
            <span className="flex items-center gap-2">
              <Star className="text-yellow-500" />
              {restaurant.rating ?? "N/A"}
            </span>

            <span
              className={`px-4 py-2 rounded-full text-sm h-fit ${
                restaurant.is_open
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {restaurant.is_open ? "Open" : "Closed"}
            </span>
          </div>

        </div>
      </div>

      {/* Menu */}
      <div className="flex justify-between items-center mb-7">
        <h2 className="text-2xl font-bold">Our Menu</h2>

        <Link
          to="/cart"
          className="flex items-center gap-2 text-orange-500 font-semibold"
        >
          <ShoppingCart size={20} />
          View Cart
        </Link>
      </div>

      {message && (
        <div className="bg-green-50 text-green-700 p-4 rounded-lg mb-5">
          {message}
        </div>
      )}

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-5">
          {error}
        </div>
      )}

      {dishes.length === 0 ? (
        <p className="text-gray-500">No dishes available.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {dishes.map((dish) => (
            <div
              key={dish.id}
              className="border rounded-xl p-6 flex justify-between gap-5"
            >
              <div className="flex-1">

                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-bold text-lg">
                    {dish.name}
                  </h3>

                  {dish.is_veg && (
                    <Leaf size={17} className="text-green-600" />
                  )}
                </div>

                <p className="text-gray-500 text-sm mb-3">
                  {dish.description}
                </p>

                <p className="font-semibold">
                  ₹{dish.price}
                </p>

                {dish.is_jain_friendly && (
                  <span className="text-xs text-green-700 mt-2 inline-block">
                    Jain friendly
                  </span>
                )}

              </div>

              <div className="flex flex-col justify-between items-end">

                {/* Corrected availability mapping */}
                <span
                  className={`text-xs px-2 py-1 rounded ${
                    dish.is_available
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {dish.is_available ? "Available" : "Unavailable"}
                </span>

                <button
                  onClick={() => handleAddToCart(dish)}
                  disabled={
                    !dish.is_available ||
                    !restaurant.is_open ||
                    adding === dish.id
                  }
                  className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white px-4 py-2 rounded-lg text-sm"
                >
                  <Plus size={16} />
                  {adding === dish.id ? "Adding..." : "Add"}
                </button>

              </div>
            </div>
          ))}

        </div>
      )}

    </main>
  );
}

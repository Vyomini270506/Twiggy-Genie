
import { backendAPI } from "./api";

// Add a dish to the authenticated user's cart
export const addToCart = async (dishId, quantity = 1) => {
  const token = localStorage.getItem("twiggy_access_token");

  if (!token) {
    throw new Error("Please log in before adding items to your cart.");
  }

  const response = await backendAPI.post(
    "/cart/items",
    {
      dish_id: dishId,
      quantity,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

// Fetch the authenticated user's cart
export const getCart = async () => {
  const token = localStorage.getItem("twiggy_access_token");

  if (!token) {
    throw new Error("Please log in to view your cart.");
  }

  const response = await backendAPI.get("/cart/", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};

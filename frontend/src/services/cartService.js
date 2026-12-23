
import { backendAPI } from "./api";

const getAuthHeaders = () => {
  const token = localStorage.getItem("twiggy_access_token");

  if (!token) {
    throw new Error("Please log in to continue.");
  }

  return {
    Authorization: `Bearer ${token}`,
  };
};

export const addToCart = async (dishId, quantity = 1) => {
  const response = await backendAPI.post(
    "/cart/items",
    { dish_id: dishId, quantity },
    { headers: getAuthHeaders() }
  );

  return response.data;
};

export const getCart = async () => {
  const response = await backendAPI.get("/cart/", {
    headers: getAuthHeaders(),
  });

  return response.data;
};

export const removeCartItem = async (itemId) => {
  const response = await backendAPI.delete(
    `/cart/items/${itemId}`,
    { headers: getAuthHeaders() }
  );

  return response.data;
};
export const updateCartQuantity = async (itemId, quantity) => {
  const token = localStorage.getItem("twiggy_access_token");

  if (!token) throw new Error("Please log in to continue.");

  const response = await backendAPI.patch(
    `/cart/items/${itemId}`,
    { quantity },
    { headers: { Authorization: `Bearer ${token}` } }
  );

  return response.data;
};
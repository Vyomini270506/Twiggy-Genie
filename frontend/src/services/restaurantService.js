import { backendAPI } from "./api";

// Fetch all restaurants
export const getRestaurants = async () => {
  const response = await backendAPI.get("/restaurants/");
  return response.data;
};

// Search restaurants with filters
export const searchRestaurants = async (filters = {}) => {
  const response = await backendAPI.get("/restaurants/search", {
    params: filters,
  });

  return response.data;
};

// Get restaurant details
export const getRestaurant = async (restaurantId) => {
  const response = await backendAPI.get(
    `/restaurants/${restaurantId}`
  );

  return response.data;
};

// Get restaurant menu
export const getRestaurantMenu = async (restaurantId) => {
  const response = await backendAPI.get(
    `/restaurants/${restaurantId}/menu`
  );

  return response.data;
};

// Search dishes
export const searchDishes = async (filters = {}) => {
  const response = await backendAPI.get("/dishes/search", {
    params: filters,
  });

  return response.data;
};

import { backendAPI } from "./api";

const getHeaders = () => {
  const token = localStorage.getItem("twiggy_access_token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  return { Authorization: `Bearer ${token}` };
};

export const getProfile = async () => {
  const response = await backendAPI.get("/users/profile", {
    headers: getHeaders(),
  });

  return response.data;
};

export const updateProfile = async (profileData) => {
  const response = await backendAPI.put(
    "/users/profile",
    profileData,
    { headers: getHeaders() }
  );

  return response.data;
};

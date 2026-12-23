
import { backendAPI } from "./api";

export const signup = async (userData) => {
  const response = await backendAPI.post("/api/signup", userData);

  if (response.data.token) {
    localStorage.setItem("twiggy_access_token", response.data.token);
  }

  return response.data;
};

export const login = async (credentials) => {
  const response = await backendAPI.post("/api/login", credentials);

  if (response.data.token) {
    localStorage.setItem("twiggy_access_token", response.data.token);
  }

  return response.data;
};

export const logout = () => {
  localStorage.removeItem("twiggy_access_token");
};

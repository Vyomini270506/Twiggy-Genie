
import axios from "axios";

// Commerce backend
export const backendAPI = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Genie Agent
export const agentAPI = axios.create({
  baseURL: import.meta.env.VITE_AGENT_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach the logged-in Twiggy user's token
const attachAuthToken = (config) => {
  const token = localStorage.getItem("twiggy_access_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
};

backendAPI.interceptors.request.use(attachAuthToken);
agentAPI.interceptors.request.use(attachAuthToken);

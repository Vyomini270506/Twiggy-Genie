import axios from "axios";

// Commerce backend — restaurants, menus, carts, orders, profile
export const backendAPI = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Genie Agent — natural-language chat
export const agentAPI = axios.create({
  baseURL: import.meta.env.VITE_AGENT_URL,
  headers: {
    "Content-Type": "application/json",
  },
});
// UI-only compatibility adapter.
// Reuses the existing Google AI Studio project's API clients and environment variables.
// Do not replace services/api.js or any existing service implementation.
export { backendAPI, agentAPI } from "./api";

export const isBackendConfigured = Boolean(import.meta.env.VITE_BACKEND_URL);
export const isAgentConfigured = Boolean(import.meta.env.VITE_AGENT_URL);

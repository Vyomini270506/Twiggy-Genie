
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const BACKEND_URL =
  "https://viewed-databases-start-football.trycloudflare.com";

const MCP_URL =
  "https://tion-camps-paper-formats.trycloudflare.com/mcp";

const REDIRECT_URI = `${window.location.origin}/mcp`;

let client = null;
let transport = null;

function randomString(length = 64) {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

  const bytes = crypto.getRandomValues(new Uint8Array(length));

  return Array.from(bytes)
    .map((byte) => chars[byte % chars.length])
    .join("");
}

async function createCodeChallenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);

  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function registerClient() {
  const existing = sessionStorage.getItem("twiggy_oauth_client");

  if (existing) return existing;

  const response = await fetch(`${BACKEND_URL}/oauth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_name: "Twiggy MCP Playground",
      redirect_uris: [REDIRECT_URI],
    }),
  });

  if (!response.ok) {
    throw new Error(
      `OAuth registration failed (${response.status}): ${await response.text()}`
    );
  }

  const data = await response.json();

  if (!data.client_id) {
    throw new Error("OAuth server did not return a client ID.");
  }

  sessionStorage.setItem("twiggy_oauth_client", data.client_id);

  return data.client_id;
}

export async function startOAuthLogin() {
  const clientId = await registerClient();

  const verifier = randomString(96);
  const challenge = await createCodeChallenge(verifier);
  const state = randomString(32);

  sessionStorage.setItem("twiggy_code_verifier", verifier);
  sessionStorage.setItem("twiggy_oauth_state", state);

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    code_challenge: challenge,
    code_challenge_method: "S256",
    state,
    scope: "twiggy:tools",
    resource: MCP_URL,
  });

  window.location.assign(
    `${BACKEND_URL}/oauth/authorize?${params.toString()}`
  );
}

export async function completeOAuthLogin(code, returnedState) {
  const verifier = sessionStorage.getItem("twiggy_code_verifier");
  const expectedState = sessionStorage.getItem("twiggy_oauth_state");
  const clientId = sessionStorage.getItem("twiggy_oauth_client");

  if (!verifier || !expectedState || !clientId) {
    throw new Error("OAuth session expired. Please log in again.");
  }

  if (returnedState !== expectedState) {
    throw new Error("OAuth state mismatch. Please log in again.");
  }

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: verifier,
    resource: MCP_URL,
  });

  const response = await fetch(`${BACKEND_URL}/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    throw new Error(
      `Token exchange failed (${response.status}): ${await response.text()}`
    );
  }

  const data = await response.json();

  if (!data.access_token) {
    throw new Error("OAuth server did not return an access token.");
  }

  sessionStorage.setItem("twiggy_access_token", data.access_token);

  if (data.refresh_token) {
    sessionStorage.setItem("twiggy_refresh_token", data.refresh_token);
  }

  sessionStorage.removeItem("twiggy_code_verifier");
  sessionStorage.removeItem("twiggy_oauth_state");

  return data.access_token;
}

export async function connectMCP(token) {
  await disconnectMCP();

  client = new Client({
    name: "twiggy-website-playground",
    version: "1.0.0",
  });

  transport = new StreamableHTTPClientTransport(new URL(MCP_URL), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });

  try {
    await client.connect(transport);

    const response = await client.listTools();

    return response.tools || [];
  } catch (error) {
    await disconnectMCP();
    throw error;
  }
}

export async function executeMCPTool(name, args = {}) {
  if (!client) {
    throw new Error("MCP is not connected.");
  }

  return await client.callTool({
    name,
    arguments: args,
  });
}

export async function disconnectMCP() {
  if (client) {
    try {
      await client.close();
    } catch (error) {
      console.warn("MCP disconnect:", error);
    }
  }

  client = null;
  transport = null;
}

export async function logoutMCP() {
  await disconnectMCP();

  sessionStorage.removeItem("twiggy_access_token");
  sessionStorage.removeItem("twiggy_refresh_token");
  sessionStorage.removeItem("twiggy_oauth_client");
  sessionStorage.removeItem("twiggy_code_verifier");
  sessionStorage.removeItem("twiggy_oauth_state");
}

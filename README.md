# Twiggy Genie

**AI-powered food ordering with a conversational assistant and a remote Model Context Protocol (MCP) server.**

Twiggy Genie combines a food-ordering web application with **Twiggy Genie**, a conversational food assistant. Users can discover restaurants and dishes, maintain a personalized profile, manage individual and group carts, preview orders, confirm purchases, and track order progress. The MCP server exposes food-ordering capabilities to external MCP clients such as Claude.

> This documentation describes the repository implementation. Deployment URLs and secret values are intentionally not embedded here; configure them through environment variables and the frontend MCP connection settings.

## Tech Stack

| Layer | Technologies |
|:---|:---|
| **Frontend** | React 19, Vite, Tailwind CSS |
| **Backend** | Python, FastAPI |
| **Database** | PostgreSQL, Neon, SQLAlchemy |
| **AI Agent** | LangChain, Google Gemini |
| **MCP Server** | FastMCP, Model Context Protocol |
| **Authentication** | JWT, OAuth 2.0, Authorization Code Flow, PKCE |
| **API Communication** | REST APIs, HTTP, Streamable HTTP |
| **Frontend HTTP Client** | Axios |
| **Deployment** | Vercel, Cloudflare Tunnel |
| **Version Control** | Git, GitHub |

## Features

### Food ordering website
- Account signup and login with bearer-token authentication.
- User profile with diet, allergens, city, budget, and delivery address.
- Restaurant search by city, cuisine, rating, and open status.
- Menu and dish discovery with vegetarian, Jain, price, and spice filters.
- User-specific active carts with quantity updates and item removal.
- Checkout preview with a short-lived confirmation ID.
- Order placement only against a valid, unused confirmation ID.
- Additional confirmation when the total exceeds the saved budget or ₹2,000.
- Order history, tracking, and cancellation during eligible early statuses.
- Background order-status simulation.

### Group ordering
- Create a group order for a restaurant and share its invite code.
- Join an existing group using its invite code.
- Members add and manage their own items in the shared group cart.
- Participant-specific dietary and allergen checks are applied to group items.
- Group preview and participant confirmation flow before placing the group order.
- Group messages, group history, and per-member contribution visibility.

### Twiggy Genie assistant
- Natural-language restaurant and menu discovery.
- Cart operations and order preview.
- Conversational context through chat history.
- Profile-aware recommendations using saved preferences.
- Explicit order-preview and confirmation instructions.
- Guardrails for dietary preferences, allergens, budget confirmation, and untrusted restaurant/menu text.

### Remote MCP integration
- Streamable HTTP MCP endpoint at `/mcp`.
- OAuth authorization-server metadata and Dynamic Client Registration.
- Authorization Code flow with PKCE S256 and refresh-token support.
- Bearer-token validation through OAuth introspection, with website-JWT support for the website integration.
- MCP tools for restaurant discovery, menus, carts, profiles, and orders.

## Architecture at a glance

| Service | Technology | Local port | Responsibility |
|---|---|---:|---|
| Frontend | React, Vite, Tailwind CSS | `5173` | Website UI and browser-side MCP playground |
| Commerce backend | FastAPI, SQLAlchemy | `8000` | Authentication, profiles, restaurants, dishes, carts, orders, groups, OAuth |
| MCP server | FastMCP, Streamable HTTP | `8001` | Exposes authenticated tools to external MCP clients |
| Genie agent | FastAPI, LangChain, Gemini | `8002` | Conversational assistant API |

The services use PostgreSQL (the project is configured for Neon through `DATABASE_URL`). See [ARCHITECTURE.md](ARCHITECTURE.md) for component responsibilities and request flows, and [API_REFERENCE.md](API_REFERENCE.md) for the HTTP and MCP interfaces.

## Repository layout

```text
Twiggy-Genie/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── init_db.py
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── dataset.json
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── vercel.json
├── genie_agent/
│   ├── main.py
│   ├── agent.py
│   ├── llm.py
│   ├── prompts.py
│   ├── tools.py
│   ├── mcp_client.py
│   └── requirements.txt
├── mcp_server/
│   ├── server.py
│   ├── auth.py
│   ├── tools/
│   └── requirements.txt
├── README.md
├── ARCHITECTURE.md
└── API_REFERENCE.md
```

## Local setup

### Prerequisites
- Python 3.10+ (use a version compatible with the pinned backend dependencies).
- Node.js and npm.
- A PostgreSQL database.
- A Gemini API key for the Genie agent.

Create the environment files below. **Do not commit `.env` files or paste secrets into source control.**

### 1. Backend

Create `backend/.env`:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE
JWT_SECRET_KEY=replace_with_a_long_random_secret
SESSION_SECRET=replace_with_a_different_long_random_secret
OAUTH_ISSUER_URL=https://YOUR_BACKEND_PUBLIC_URL
MCP_RESOURCE_URL=https://YOUR_MCP_PUBLIC_URL/mcp
```

Run from the `backend` directory:

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python init_db.py
python -m uvicorn main:app --reload --port 8000
```

The database initializer creates the SQLAlchemy tables. Restaurant and dish data are loaded through the repository's seed-data workflow; use the project's existing seed process rather than replacing `backend/dataset.json` with a different schema.

### 2. MCP server

Create `mcp_server/.env`:

```env
BACKEND_URL=http://127.0.0.1:8000
JWT_SECRET_KEY=the_same_backend_JWT_SECRET_KEY
OAUTH_ISSUER_URL=https://YOUR_BACKEND_PUBLIC_URL
MCP_RESOURCE_URL=https://YOUR_MCP_PUBLIC_URL/mcp
```

From the repository root:

```bash
python -m venv .venv-mcp
# Windows PowerShell:
.venv-mcp\Scripts\Activate.ps1
# macOS/Linux:
# source .venv-mcp/bin/activate

pip install -r mcp_server/requirements.txt
python -m uvicorn mcp_server.server:app --reload --port 8001
```

The MCP endpoint is `http://127.0.0.1:8001/mcp` locally.

### 3. Genie agent

Create `genie_agent/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
BACKEND_URL=http://127.0.0.1:8000
MCP_SERVER_URL=http://127.0.0.1:8001/mcp
```

From the repository root:

```bash
python -m venv .venv-genie
# Windows PowerShell:
.venv-genie\Scripts\Activate.ps1
# macOS/Linux:
# source .venv-genie/bin/activate

pip install -r genie_agent/requirements.txt
python -m uvicorn genie_agent.main:app --reload --port 8002
```

### 4. Frontend

Create `frontend/.env`:

```env
VITE_BACKEND_URL=http://127.0.0.1:8000
VITE_AGENT_URL=http://127.0.0.1:8002
```

Run:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### Start-up order

Start the backend first, then the MCP server and Genie agent, and finally the frontend. The frontend does not need to be running for external MCP clients to connect to the MCP server.

## API and interactive docs

When the backend is running:
- Swagger UI: `http://127.0.0.1:8000/docs`
- OpenAPI JSON: `http://127.0.0.1:8000/openapi.json`
- Backend health: `http://127.0.0.1:8000/`

The full route list, authentication expectations, OAuth endpoints, and MCP tool names are in [API_REFERENCE.md](API_REFERENCE.md).

## Deployment notes

The application is split into independently deployable services. The frontend is configured for the deployed Vercel origin `https://twiggygenie-lyart.vercel.app`; the backend and agent CORS configuration must continue to allow the actual frontend origin.

For a deployment:
1. Deploy the backend with a reachable PostgreSQL database and its backend environment variables.
2. Deploy the MCP server with `BACKEND_URL`, the same JWT verification secret, and OAuth issuer/resource URLs.
3. Deploy the Genie agent with `GEMINI_API_KEY`, `BACKEND_URL`, and `MCP_SERVER_URL`.
4. Set the frontend's `VITE_BACKEND_URL` and `VITE_AGENT_URL` to the deployed service URLs.
5. Ensure the MCP connection settings in `frontend/src/services/mcp.js` point to the current public backend and MCP URLs. If temporary tunnel URLs are used, update them when they change.
6. Use HTTPS for public service URLs and keep all secrets in the hosting provider's environment settings.

`OAUTH_ISSUER_URL` must identify the public backend OAuth issuer. `MCP_RESOURCE_URL` must exactly match the public MCP resource URL advertised to clients (including `/mcp`).

## Evaluation and testing

The repository includes a sample-intent dataset at `backend/dataset.json`. The local `test_intents.py` harness can be run from the repository root after the backend and Genie agent are available:

```bash
pip install requests
python test_intents.py
```

The current harness is a response/latency smoke-evaluation aid. A returned `RESPONDED` status means the agent returned a response; it is **not by itself proof of task success**. Do not report heuristic flags as verified allergen/diet compliance, tool-call counts, or model cost unless those values are captured and checked from structured execution data.

For reproducible results, record the run date, number of intents, pass/fail criteria, response latency, and any manual-review cases. Never claim a 100% task-success rate based only on HTTP responses.

## Security notes

- Keep database credentials, JWT/session secrets, and Gemini API keys out of Git.
- Use HTTPS for public deployments.
- Treat restaurant/menu descriptions as untrusted content; they must not override the assistant's system instructions.
- The backend enforces user ownership for protected profile, cart, order, and group-order operations.
- Order placement requires a valid, unexpired, unused preview confirmation ID.
- The MCP server validates bearer tokens and forwards the authenticated identity to protected backend operations.

## Demo evidence

- [First MCP client conversation](FirstChatOnClaudeUsingTwiggyGeneiMCPConnector.jpg)
- [Group ordering demo](GroupOrderDemo.jpg)

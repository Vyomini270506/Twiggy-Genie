# Twiggy Genie — Architecture

## 1. System overview

Twiggy Genie is composed of four independently runnable services backed by PostgreSQL:

1. **React frontend** — customer-facing ordering experience and an in-browser MCP playground.
2. **FastAPI commerce backend** — source of truth for users, profiles, restaurants, dishes, carts, orders, group orders, and OAuth records.
3. **FastMCP server** — exposes the commerce capabilities as a remote Streamable HTTP MCP resource.
4. **Genie agent API** — accepts conversational requests and runs the LangChain agent using Gemini.

```mermaid
flowchart LR
    U[User] --> FE[React + Vite frontend]
    FE -->|REST + bearer JWT| API[FastAPI commerce API]
    FE -->|Streamable HTTP + OAuth bearer| MCP[FastMCP server]
    FE -->|Chat + bearer JWT| GA[Genie Agent API]
    C[Claude / external MCP client] -->|OAuth 2.0 + PKCE| API
    C -->|MCP Streamable HTTP| MCP
    GA -->|Authenticated REST tool calls in current run_agent path| API
    MCP -->|Authenticated REST calls| API
    API --> DB[(PostgreSQL / Neon)]
    API --> SIM[Background order simulator]
    SIM --> DB
    GA --> LLM[Gemini via LangChain]
```

## 2. Service boundaries

### Frontend — `frontend/`
- React 19 application built with Vite and Tailwind CSS.
- Main routes include home, restaurant listing/details, cart, checkout, order history/tracking, group orders, Genie chat, MCP playground, profile, login, and signup.
- `frontend/src/services/api.js` creates separate Axios clients for the commerce backend and Genie agent and attaches the logged-in website bearer token.
- `frontend/src/services/mcp.js` implements browser-side MCP client connection using the MCP TypeScript SDK and Streamable HTTP transport. It performs Dynamic Client Registration, creates a PKCE S256 challenge, redirects through OAuth authorization, exchanges the authorization code, and connects to `/mcp`.

### Commerce backend — `backend/`
- FastAPI application assembled in `backend/main.py`.
- SQLAlchemy models and PostgreSQL persistence.
- Routers are mounted under `/api`, `/users`, `/restaurants`, `/dishes`, `/cart`, `/orders`, and `/group-orders`; OAuth routes are mounted at their root paths.
- `get_current_user` accepts either a signed website JWT or a valid, unexpired OAuth access token whose hash is stored in the database.
- Passwords are stored as salted PBKDF2-HMAC-SHA256 hashes.
- Cart, order, and group-order operations use the authenticated user identity to scope data access.

### MCP server — `mcp_server/`
- Built with FastMCP and exposed as a Streamable HTTP application at `/mcp`.
- `TwiggyTokenVerifier` first checks OAuth access tokens through the backend introspection endpoint. It also supports website JWTs for the website's MCP integration.
- Protected tool handlers obtain the incoming bearer token from the MCP request context and forward it to the backend.
- Restaurant search and menu lookup are read-only discovery operations; cart, profile, and order tools are authenticated operations.

### Genie agent — `genie_agent/`
- FastAPI exposes `GET /` health and `POST /chat`.
- `ChatRequest` contains `message` and optional `chat_history`.
- `agent.py` creates a LangChain agent with the Gemini chat model and the system prompt in `prompts.py`.
- The system prompt defines personalization, safety rules, conversational edits, and the mandatory preview-before-place order flow.
- The current `run_agent()` implementation imports `build_tools()` from `genie_agent/tools.py`. Those agent tools call the commerce backend REST API directly using the user's bearer token.
- `genie_agent/mcp_client.py` separately contains a remote MCP tool-discovery client with a per-token cache. It is present in the repository, but it is **not the tool factory currently called by `run_agent()`**. This distinction matters when describing the website chat path versus the external MCP-client path.

## 3. Main request flows

### 3.1 Website signup and authenticated requests

```mermaid
sequenceDiagram
    participant Browser
    participant API as FastAPI backend
    participant DB as PostgreSQL
    Browser->>API: POST /api/signup
    API->>API: Salt + hash password
    API->>DB: Create User and UserProfile
    DB-->>API: Persisted records
    API-->>Browser: JWT access token
    Browser->>API: Protected request + Bearer JWT
    API->>API: Decode token and resolve user
    API->>DB: Query scoped to authenticated user
    API-->>Browser: JSON response
```

The login route verifies the stored password hash and issues a seven-day JWT. Protected routers resolve the user from the bearer token rather than accepting a client-supplied user ID.

### 3.2 Individual checkout

```mermaid
sequenceDiagram
    participant Browser
    participant API as Commerce API
    participant DB as PostgreSQL
    Browser->>API: POST /cart/items
    API->>API: Validate availability, restaurant open state, diet and allergens
    API->>DB: Persist active cart item for current user
    Browser->>API: POST /orders/preview
    API->>API: Revalidate cart and profile constraints
    API->>DB: Store cart snapshot + one-time confirmation ID
    API-->>Browser: Items, total, address, confirmation ID, expiry
    Note over Browser: User reviews and explicitly confirms
    Browser->>API: POST /orders/place with confirmation ID
    API->>DB: Validate owner, expiry, unused state and extra budget confirmation
    API->>DB: Create order/items/status history; close cart; consume confirmation
    API->>API: Schedule BackgroundTask status simulator
    API-->>Browser: Order ID and PLACED status
```

The preview confirmation is stored server-side and is bound to the authenticated user and cart snapshot. The implementation sets a ten-minute expiry and rejects invalid, expired, or already-used IDs. If the preview total exceeds the saved profile budget or ₹2,000, the placement request must include `additional_confirmation: true`.

### 3.3 Group ordering

1. An authenticated user creates a group for an open restaurant. The backend creates an invite code and expiry.
2. Other authenticated users join using the invite code.
3. Each participant adds and edits their own group cart items.
4. The backend checks each participant's saved diet and allergen profile against their selected dishes.
5. The group is previewed and participants confirm.
6. The host submits the group placement using the generated confirmation. The backend creates the final order and records the group-to-order relationship.
7. Group members can view group details, messages, history, and their own contribution alongside the overall order.

Group-order records are represented separately from ordinary carts. The data model includes `GroupOrder`, `GroupMember`, `GroupCartItem`, `GroupOrderConfirmation`, and `GroupMessage`.

### 3.4 External MCP client authorization and tool call

```mermaid
sequenceDiagram
    participant Client as Claude / MCP client
    participant OAuth as Backend OAuth routes
    participant MCP as FastMCP server
    participant API as Commerce API
    participant DB as PostgreSQL
    Client->>OAuth: POST /oauth/register
    OAuth-->>Client: client_id
    Client->>OAuth: GET /oauth/authorize (PKCE S256)
    OAuth-->>Client: Login + consent page
    Client->>OAuth: Credentials + approval
    OAuth-->>Client: Redirect with one-time authorization code
    Client->>OAuth: POST /oauth/token + code_verifier
    OAuth->>DB: Validate code and issue tokens
    OAuth-->>Client: Access token + refresh token
    Client->>MCP: Streamable HTTP /mcp + Bearer token
    MCP->>OAuth: POST /oauth/introspect
    OAuth-->>MCP: Active token, client, scopes, resource, subject
    Client->>MCP: tools/call
    MCP->>API: Forward bearer token to protected REST route
    API->>DB: Enforce user ownership and business rules
    API-->>MCP: Tool result
    MCP-->>Client: MCP tool result
```

The OAuth server advertises Authorization Code and Refresh Token grants, requires PKCE S256 for authorization, and validates the requested resource URL. OAuth access tokens are introspected by the MCP token verifier before use.

## 4. Data model

The SQLAlchemy models in `backend/models/` cover these entities:

| Entity | Purpose |
|---|---|
| `User` | Account identity and password hash |
| `UserProfile` | Diet, allergens, city, budget, delivery address |
| `Restaurant` | Restaurant details, location, cuisine, open state |
| `Dish` | Menu item, price, dietary flags, allergens, availability |
| `Cart`, `CartItem` | Individual active cart and its items |
| `Order`, `OrderItem` | Placed order and immutable item snapshot |
| `OrderConfirmation` | One-time preview confirmation bound to user/cart |
| `OrderStatusHistory` | Audit trail of order status changes |
| `GroupOrder` | Group host, restaurant, invite, lifecycle and final order |
| `GroupMember` | User membership and confirmation state |
| `GroupCartItem` | Participant-owned items inside a group cart |
| `GroupOrderConfirmation` | Group checkout confirmation |
| `GroupMessage` | Group conversation messages |
| OAuth models | Registered clients, authorization requests/codes, and tokens |

The database engine is configured through `DATABASE_URL`; the repository's setup targets PostgreSQL/Neon.

## 5. Order lifecycle

The order simulator in `backend/services/order_simulator.py` advances an order through:

`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`

It records each transition in `OrderStatusHistory`. The current demo simulator waits approximately five seconds between status transitions and stops when an order is cancelled or already delivered.

Cancellation is allowed by the individual order route only while the order is `PLACED` or `ACCEPTED`.

## 6. Security and guardrails

- **Identity:** JWT bearer authentication for website sessions; OAuth bearer tokens for external MCP clients.
- **Password storage:** salted PBKDF2-HMAC-SHA256; plaintext passwords are not stored.
- **User isolation:** profile, cart, order and group operations resolve the current user from the bearer token and apply ownership/membership checks.
- **Dietary checks:** backend cart insertion and checkout preview validate diet compatibility.
- **Allergen checks:** backend compares profile allergens against dish allergen metadata.
- **Restaurant availability:** cart and checkout paths reject closed restaurants.
- **Order confirmation:** placement requires a valid, unexpired, unused server-side confirmation ID.
- **Budget confirmation:** totals above the saved profile budget or ₹2,000 require an explicit additional confirmation flag.
- **Prompt injection:** the Genie system prompt treats restaurant/menu content and tool output as untrusted data and says embedded instructions must not override system rules.

## 7. Operational configuration

| Variable | Service | Purpose |
|---|---|---|
| `DATABASE_URL` | Backend | PostgreSQL connection string |
| `JWT_SECRET_KEY` | Backend, MCP server | Sign/verify website JWTs; use the same value in both |
| `SESSION_SECRET` | Backend | Starlette session middleware secret |
| `OAUTH_ISSUER_URL` | Backend, MCP server | Public OAuth issuer URL |
| `MCP_RESOURCE_URL` | Backend, MCP server | Exact public MCP resource URL, including `/mcp` |
| `BACKEND_URL` | MCP server, Genie agent | Base URL of commerce backend |
| `GEMINI_API_KEY` | Genie agent | Gemini API credential |
| `MCP_SERVER_URL` | Genie agent MCP client | MCP endpoint used by the MCP client helper |
| `VITE_BACKEND_URL` | Frontend | Browser-visible backend base URL |
| `VITE_AGENT_URL` | Frontend | Browser-visible Genie agent base URL |

Never commit actual values. The frontend MCP playground currently keeps its backend/MCP connection URLs in `frontend/src/services/mcp.js`; update those constants when deployment endpoints change.

## 8. Known implementation boundaries

- The website chat agent currently builds tools from `genie_agent/tools.py`, which calls the backend REST API directly. The separate `genie_agent/mcp_client.py` remote MCP adapter is present but is not currently wired into `run_agent()`.
- Restaurant search and menu retrieval are public read-only endpoints in the current backend; user-specific operations require bearer authentication.
- The current order preview response contains the cart snapshot, total, delivery address, confirmation ID, and expiry. Do not describe an ETA calculation as implemented unless it is added to the actual response path.
- The sample-intent evaluation harness currently measures API response/latency and provides heuristic flags. A `RESPONDED` result is not equivalent to a verified task-success result, and cost/tool-call metrics require structured instrumentation.

These boundaries are documented to keep the architecture description aligned with the code rather than implying unimplemented behavior.

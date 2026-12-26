# Twiggy Genie — API Reference

Base URL examples below use the local commerce backend at `http://127.0.0.1:8000`. The FastAPI app also exposes Swagger UI at `/docs` and OpenAPI JSON at `/openapi.json`.

## Authentication conventions

Protected REST routes use:

```http
Authorization: Bearer <access_token>
```

The website obtains a JWT from signup/login. The MCP OAuth flow obtains an OAuth access token. The backend's `get_current_user` dependency accepts either a valid website JWT or a valid, unexpired OAuth access token.

Restaurant and dish discovery routes are public in the current implementation. Profile, cart, order, and group-order routes require authentication.

---

## 1. Authentication

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/signup` | Public | Create account and initial profile; returns JWT |
| `POST` | `/api/login` | Public | Verify credentials; returns JWT |
| `POST` | `/api/eval/token` | Public | Create a fresh evaluation user/profile and return JWT |
| `GET` | `/api/me` | Bearer | Return current account identity |

### Signup body

```json
{
  "name": "Aarav",
  "email": "aarav@example.com",
  "password": "use-a-strong-password",
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Surat",
  "budget": 500,
  "address": "Delivery address"
}
```

Supported profile diets in the profile route are `veg`, `nonveg`, `eggetarian`, and `jain`.

### Login body

```json
{
  "email": "aarav@example.com",
  "password": "use-a-strong-password"
}
```

### Evaluation-token body

```json
{
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Surat",
  "budget": 500
}
```

Response:

```json
{ "token": "<jwt>" }
```

---

## 2. User profile

All routes require Bearer authentication.

| Method | Path | Description |
|---|---|---|
| `GET` | `/users/profile` | Read current user's profile |
| `PUT` | `/users/profile` | Update diet, allergens, city, budget, and/or address |

Example update:

```json
{
  "diet": "jain",
  "allergens": ["peanut", "soy"],
  "budget": 700
}
```

Only the fields supplied are changed. The route validates allowed diet values, allergen list values, positive budget, and non-empty city/address strings.

---

## 3. Restaurants

These discovery routes are public.

| Method | Path | Query/body | Description |
|---|---|---|---|
| `GET` | `/restaurants/` | — | List restaurants |
| `GET` | `/restaurants/search` | `city`, `cuisine`, `min_rating`, `only_open` | Search/filter restaurants |
| `GET` | `/restaurants/{restaurant_id}` | — | Get restaurant details |
| `GET` | `/restaurants/{restaurant_id}/menu` | — | Get restaurant and menu |

Example:

```http
GET /restaurants/search?city=Surat&cuisine=Indian&min_rating=4&only_open=true
```

---

## 4. Dishes

These discovery routes are public.

| Method | Path | Query/body | Description |
|---|---|---|---|
| `GET` | `/dishes/` | — | List dishes |
| `GET` | `/dishes/search` | `name`, `cuisine`, `restaurant_id`, `is_veg`, `is_jain_friendly`, `max_price`, `spice_level` | Search/filter available dishes |
| `GET` | `/dishes/{dish_id}` | — | Get dish details |

Example:

```http
GET /dishes/search?is_veg=true&is_jain_friendly=true&max_price=300
```

---

## 5. Individual cart

All routes require Bearer authentication and operate on the authenticated user's active cart.

| Method | Path | Description |
|---|---|---|
| `POST` | `/cart/items` | Add a dish |
| `GET` | `/cart/` | View active cart |
| `PATCH` | `/cart/items/{item_id}` | Update quantity |
| `DELETE` | `/cart/items/{item_id}` | Remove item |

Add item:

```json
{
  "dish_id": "DISH-ID",
  "quantity": 2
}
```

Update quantity:

```json
{
  "quantity": 3
}
```

The backend rejects unavailable dishes, closed restaurants, diet/allergen conflicts, mixed-restaurant carts, and invalid quantities.

---

## 6. Orders

All routes require Bearer authentication.

| Method | Path | Description |
|---|---|---|
| `GET` | `/orders/` | Get current user's order history (including completed group orders in which they participated) |
| `POST` | `/orders/preview` | Validate active cart and create a confirmation ID |
| `POST` | `/orders/place` | Place order using a valid preview confirmation |
| `GET` | `/orders/{order_id}` | Track an order belonging to the current user |
| `POST` | `/orders/{order_id}/cancel` | Cancel an eligible order |

### Preview

No request body is required.

```http
POST /orders/preview
```

The response includes `confirmation_id`, item snapshot, total, delivery address, `requires_confirmation`, and a ten-minute expiry.

### Place order

```json
{
  "confirmation_id": "ID-RETURNED-BY-PREVIEW",
  "additional_confirmation": false
}
```

Rules:
- The confirmation ID must exist, belong to the authenticated user, be unused, and not be expired.
- It is bound to the cart snapshot used to generate the preview.
- If the total exceeds the saved profile budget or ₹2,000, `additional_confirmation` must be explicitly `true`.
- Successful placement marks the confirmation as used, checks out the cart, creates order items and initial status history, and starts the background status simulator.

Cancellation is accepted only while status is `PLACED` or `ACCEPTED`.

---

## 7. Group orders

All group-order routes require Bearer authentication. Membership is required for group-specific participant operations.

| Method | Path | Description |
|---|---|---|
| `POST` | `/group-orders/` | Create group order |
| `POST` | `/group-orders/join/{invite_code}` | Join using invite code |
| `POST` | `/group-orders/{group_id}/items` | Add an item for the current participant |
| `GET` | `/group-orders/{group_id}/cart` | View group cart |
| `PATCH` | `/group-orders/{group_id}/items/{item_id}` | Update a group item |
| `DELETE` | `/group-orders/{group_id}/items/{item_id}` | Remove a group item |
| `POST` | `/group-orders/{group_id}/preview` | Generate group checkout preview |
| `POST` | `/group-orders/{group_id}/confirm` | Record participant confirmation |
| `POST` | `/group-orders/{group_id}/place` | Place the confirmed group order |
| `GET` | `/group-orders/history` | Get group-order history for current user |
| `GET` | `/group-orders/mine` | Get groups associated with current user |
| `GET` | `/group-orders/{group_id}` | Get group details |
| `POST` | `/group-orders/{group_id}/messages` | Send a group message |
| `GET` | `/group-orders/{group_id}/messages` | Read group messages (`limit`, `before_id` supported) |

Create group example:

```json
{
  "restaurant_id": "RESTAURANT-ID",
  "budget_limit": 1500,
  "expiry_hours": 2
}
```

`expiry_hours` is constrained by the route to 1–24 hours. `budget_limit` is optional and must be positive when supplied. The restaurant must exist and be open.

Group item body:

```json
{
  "dish_id": "DISH-ID",
  "quantity": 1
}
```

The backend validates each participant's own diet and allergens against their group-cart items. Group checkout uses a separate preview/confirmation lifecycle.

---

## 8. OAuth 2.0 endpoints

These routes are hosted by the commerce backend. OAuth authorization uses Authorization Code with PKCE S256; the token endpoint also supports refresh-token grants.

| Method | Path | Description |
|---|---|---|
| `GET` | `/.well-known/oauth-authorization-server` | OAuth authorization-server metadata |
| `POST` | `/oauth/register` | Dynamic Client Registration |
| `GET` | `/oauth/authorize` | Validate authorization request and show login/approval page |
| `POST` | `/oauth/authorize` | Authenticate user, record approval, redirect with authorization code |
| `POST` | `/oauth/token` | Exchange authorization code or refresh token |
| `POST` | `/oauth/introspect` | Validate access token for MCP server |

Registration example:

```json
{
  "client_name": "Example MCP Client",
  "redirect_uris": ["https://client.example/callback"]
}
```

The authorization request must include `response_type=code`, a registered `client_id` and `redirect_uri`, `code_challenge`, `code_challenge_method=S256`, `state`, and the configured MCP `resource`.

The token endpoint expects `application/x-www-form-urlencoded` fields. For an authorization-code grant, it requires `grant_type`, `client_id`, `code`, `redirect_uri`, `code_verifier`, and `resource`. For refresh, it requires `grant_type=refresh_token`, `client_id`, and `refresh_token`.

Introspection accepts:

```json
{
  "token": "<access-token>"
}
```

---

## 9. MCP interface

The MCP server exposes Streamable HTTP at:

```text
http://127.0.0.1:8001/mcp
```

The server registers these tools:

| Tool | Purpose |
|---|---|
| `search_restaurants` | Search by city, cuisine, rating, and open status |
| `get_menu` | Retrieve a restaurant menu |
| `add_to_cart` | Add a dish to the authenticated user's cart |
| `view_cart` | Read the active cart |
| `preview_order` | Validate cart and generate confirmation ID |
| `place_order` | Place using the preview confirmation ID |
| `track_order` | Track an order |
| `cancel_order` | Cancel an eligible order |
| `get_order_history` | Read order history |
| `get_profile` | Read profile and food preferences |
| `update_profile` | Update profile preferences |
| `hello_genie` | MCP server health check |

The MCP server validates bearer tokens. Protected tools forward the incoming bearer token to the corresponding backend endpoint. Restaurant search and menu lookup are read-only public discovery operations in the current backend implementation.

---

## 10. Health and diagnostics

| Service | Local check |
|---|---|
| Backend | `GET http://127.0.0.1:8000/` |
| Genie agent | `GET http://127.0.0.1:8002/` |
| Backend Swagger UI | `http://127.0.0.1:8000/docs` |
| MCP | Connect an MCP client to `http://127.0.0.1:8001/mcp` and call `hello_genie` |

For deployed environments, substitute the service's public HTTPS base URL.


import os
import uvicorn

from dotenv import load_dotenv
from mcp.server.fastmcp import FastMCP, Context
from mcp.server.auth.settings import AuthSettings
from starlette.middleware.cors import CORSMiddleware
from mcp_server.auth import TwiggyTokenVerifier

# Load the backend .env even when this server is launched from the project root.
ENV_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    ".env"
)
load_dotenv(ENV_PATH)

OAUTH_ISSUER_URL = os.environ["OAUTH_ISSUER_URL"]
MCP_RESOURCE_URL = os.environ["MCP_RESOURCE_URL"]


# Create the protected MCP resource server.
# FastMCP publishes OAuth Protected Resource Metadata automatically.
mcp = FastMCP(
    "Twiggy Genie",
    host="0.0.0.0",
    port=8001,

    # Validates every incoming bearer token through FastAPI.
    token_verifier=TwiggyTokenVerifier(),

    # Tells MCP clients where to obtain tokens and which resource
    # those tokens must be issued for.
    auth=AuthSettings(
        issuer_url=OAUTH_ISSUER_URL,
        resource_server_url=MCP_RESOURCE_URL,
        required_scopes=[],
        validate_token_resource=True
    )
)


# --------------------------------------------------
# RESTAURANT AND MENU TOOLS
# --------------------------------------------------

from mcp_server.tools.restaurants import (
    search_restaurants as search_restaurants_backend
)
from mcp_server.tools.menu import (
    get_menu as get_menu_backend
)

from mcp_server.tools.cart import (
    add_to_cart as add_to_cart_backend,
    view_cart as view_cart_backend
)

from mcp_server.tools.orders import (
    preview_order as preview_order_backend,
    place_order as place_order_backend,
    track_order as track_order_backend,
    cancel_order as cancel_order_backend,
    get_order_history as get_order_history_backend
)

from mcp_server.tools.profile import (
    get_profile as get_profile_backend,
    update_profile as update_profile_backend
)


@mcp.tool()
async def search_restaurants(
    city: str | None = None,
    cuisine: str | None = None,
    min_rating: float | None = None,
    only_open: bool = True
) -> dict:
    return await search_restaurants_backend(
        city, cuisine, min_rating, only_open
    )


@mcp.tool()
async def get_menu(restaurant_id: str) -> dict:
    return await get_menu_backend(restaurant_id)


@mcp.tool()
async def add_to_cart(
    ctx: Context,
    dish_id: str,
    quantity: int = 1
) -> dict:
    return await add_to_cart_backend(ctx, dish_id, quantity)


@mcp.tool()
async def view_cart(ctx: Context) -> dict:
    return await view_cart_backend(ctx)


@mcp.tool()
async def preview_order(ctx: Context) -> dict:
    return await preview_order_backend(ctx)


@mcp.tool()
async def place_order(
    ctx: Context,
    confirmation_id: str,
    additional_confirmation: bool = False
) -> dict:
    return await place_order_backend(
        ctx, confirmation_id, additional_confirmation
    )


@mcp.tool()
async def track_order(ctx: Context, order_id: int) -> dict:
    return await track_order_backend(ctx, order_id)


@mcp.tool()
async def cancel_order(ctx: Context, order_id: int) -> dict:
    return await cancel_order_backend(ctx, order_id)

@mcp.tool()
async def get_order_history(ctx: Context) -> list:
    """Get all previous orders belonging to the authenticated user."""
    return await get_order_history_backend(ctx)

@mcp.tool()
def hello_genie() -> str:
    return "Hello! Twiggy Genie MCP server is running."


@mcp.tool()
async def get_profile(ctx: Context) -> dict:
    return await get_profile_backend(ctx)


@mcp.tool()
async def update_profile(
    ctx: Context,
    diet: str | None = None,
    allergens: list[str] | None = None,
    city: str | None = None,
    budget: float | None = None,
    address: str | None = None
) -> dict:
    return await update_profile_backend(
        ctx, diet, allergens, city, budget, address
    )


# Expose the Streamable HTTP MCP application.
app = mcp.streamable_http_app()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",

    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "Mcp-Session-Id",
        "Mcp-Protocol-Version",
        "WWW-Authenticate",
    ],
)

if __name__ == "__main__":
    uvicorn.run(
        "mcp_server.server:app",
        host="0.0.0.0",
        port=8001,
        reload=True
    )

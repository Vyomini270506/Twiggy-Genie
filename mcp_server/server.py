import uvicorn
from mcp.server.fastmcp import FastMCP, Context

from mcp_server.tools.restaurants import search_restaurants as search_restaurants_backend
from mcp_server.tools.menu import get_menu as get_menu_backend

from mcp_server.tools.cart import (
    add_to_cart as add_to_cart_backend,
    view_cart as view_cart_backend
)

from mcp_server.tools.orders import (
    preview_order as preview_order_backend,
    place_order as place_order_backend,
    track_order as track_order_backend,
    cancel_order as cancel_order_backend
)

from mcp_server.tools.profile import (
    get_profile as get_profile_backend,
    update_profile as update_profile_backend
)

mcp = FastMCP("Twiggy Genie", host="0.0.0.0", port=8001)


# 1. Search restaurants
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


# 2. Get restaurant menu
@mcp.tool()
async def get_menu(restaurant_id: str) -> dict:
    return await get_menu_backend(restaurant_id)


# 3. Add dish to cart
@mcp.tool()
async def add_to_cart(
    ctx: Context,
    dish_id: str,
    quantity: int = 1
) -> dict:
    return await add_to_cart_backend(ctx, dish_id, quantity)


# 4. View cart
@mcp.tool()
async def view_cart(ctx: Context) -> dict:
    return await view_cart_backend(ctx)


# 5. Preview order
@mcp.tool()
async def preview_order(ctx: Context) -> dict:
    return await preview_order_backend(ctx)


# 6. Place order
@mcp.tool()
async def place_order(
    ctx: Context,
    confirmation_id: str,
    additional_confirmation: bool = False
) -> dict:
    return await place_order_backend(
        ctx, confirmation_id, additional_confirmation
    )


# 7. Track order
@mcp.tool()
async def track_order(ctx: Context, order_id: int) -> dict:
    return await track_order_backend(ctx, order_id)


# 8. Cancel order
@mcp.tool()
async def cancel_order(ctx: Context, order_id: int) -> dict:
    return await cancel_order_backend(ctx, order_id)


# Health check tool
@mcp.tool()
def hello_genie() -> str:
    return "Hello! Twiggy Genie MCP server is running."


@mcp.tool()
async def get_profile(ctx: Context) -> dict:
    """View the current user's profile and food preferences."""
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
    """Update the user's diet, allergies, budget, city, or delivery address."""
    return await update_profile_backend(
        ctx, diet, allergens, city, budget, address
    )

app = mcp.streamable_http_app()


if __name__ == "__main__":
    uvicorn.run(
        "mcp_server.server:app",
        host="0.0.0.0",
        port=8001,
        reload=True
    )


"""
- FastMCP: Creates our MCP server.
- @mcp.tool(): Registers a Python function as an MCP tool.
- hello_genie(): A temporary test tool.
- streamable-http: Runs the server using the required remote transport.
- Port 8001: Keeps MCP separate from FastAPI (port 8000).
"""
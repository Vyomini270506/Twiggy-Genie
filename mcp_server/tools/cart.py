
from mcp.server.fastmcp import Context
from mcp_server.auth import backend_request


async def add_to_cart(
    ctx: Context,
    dish_id: str,
    quantity: int = 1
) -> dict:
    """Add a dish to the authenticated user's cart."""

    return await backend_request(
        ctx,
        "POST",
        "/cart/items",
        {
            "dish_id": dish_id,
            "quantity": quantity
        }
    )


async def view_cart(ctx: Context) -> dict:
    """View the authenticated user's active cart."""

    return await backend_request(
        ctx,
        "GET",
        "/cart/"
    )

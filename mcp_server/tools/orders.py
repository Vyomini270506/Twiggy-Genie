
from mcp.server.fastmcp import Context
from mcp_server.auth import backend_request


async def preview_order(ctx: Context) -> dict:
    """Preview the cart and generate an order confirmation ID."""

    return await backend_request(
        ctx,
        "POST",
        "/orders/preview"
    )


async def place_order(
    ctx: Context,
    confirmation_id: str,
    additional_confirmation: bool = False
) -> dict:
    """Place an order using a valid preview confirmation ID."""

    return await backend_request(
        ctx,
        "POST",
        "/orders/place",
        {
            "confirmation_id": confirmation_id,
            "additional_confirmation": additional_confirmation
        }
    )


async def track_order(
    ctx: Context,
    order_id: int
) -> dict:
    """Track an order belonging to the authenticated user."""

    return await backend_request(
        ctx,
        "GET",
        f"/orders/{order_id}"
    )


async def cancel_order(
    ctx: Context,
    order_id: int
) -> dict:
    """Cancel an eligible order belonging to the authenticated user."""

    return await backend_request(
        ctx,
        "POST",
        f"/orders/{order_id}/cancel"
    )
async def get_order_history(ctx: Context) -> dict:
    """Get all previous orders belonging to the authenticated user."""

    return await backend_request(
        ctx,
        "GET",
        "/orders/"
    )
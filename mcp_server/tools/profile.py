
from mcp.server.fastmcp import Context
from mcp_server.auth import backend_request


async def get_profile(ctx: Context) -> dict:
    """Get the current user's food preferences and delivery details."""
    return await backend_request(
        ctx,
        "GET",
        "/users/profile"
    )


async def update_profile(
    ctx: Context,
    diet: str | None = None,
    allergens: list[str] | None = None,
    city: str | None = None,
    budget: float | None = None,
    address: str | None = None
) -> dict:
    """Update the current user's food preferences, budget, or delivery address."""

    data = {
        "diet": diet,
        "allergens": allergens,
        "city": city,
        "budget": budget,
        "address": address
    }

    # Only send fields explicitly provided
    data = {
        key: value
        for key, value in data.items()
        if value is not None
    }

    if not data:
        raise ValueError("Provide at least one field to update.")

    return await backend_request(
        ctx,
        "PUT",
        "/users/profile",
        data
    )

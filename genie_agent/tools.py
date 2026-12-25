
import os
import httpx

from pathlib import Path
from dotenv import load_dotenv
from langchain_core.tools import tool

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(ENV_PATH)

BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000")


def build_tools(access_token: str):

    headers = {"Authorization": f"Bearer {access_token}"}

    async def request(method, endpoint, data=None, params=None):
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.request(
                method,
                f"{BACKEND_URL}{endpoint}",
                headers=headers,
                json=data,
                params=params
            )

        if response.is_error:
            try:
                detail = response.json().get("detail", response.text)
            except ValueError:
                detail = response.text

            raise RuntimeError(
                f"Backend error ({response.status_code}): {detail}"
            )

        return response.json()

    @tool
    async def search_restaurants(
        city: str = None,
        cuisine: str = None,
        min_rating: float = None,
        only_open: bool = True
    ) -> dict:
        """Search restaurants by city, cuisine and rating."""
        params = {
            "city": city,
            "cuisine": cuisine,
            "min_rating": min_rating,
            "only_open": only_open
        }
        return await request(
            "GET", "/restaurants/search",
            params={k: v for k, v in params.items() if v is not None}
        )

    @tool
    async def get_menu(restaurant_id: str) -> dict:
        """Get the menu of a restaurant."""
        return await request(
            "GET", f"/restaurants/{restaurant_id}/menu"
        )

    @tool
    async def add_to_cart(dish_id: str, quantity: int = 1) -> dict:
        """Add a dish to the authenticated user's cart."""
        return await request(
            "POST", "/cart/items",
            {"dish_id": dish_id, "quantity": quantity}
        )

    @tool
    async def view_cart() -> dict:
        """View the user's active cart."""
        return await request("GET", "/cart/")

    @tool
    async def preview_order() -> dict:
        """Preview the cart and generate an order confirmation ID."""
        return await request("POST", "/orders/preview")

    @tool
    async def place_order(
        confirmation_id: str,
        additional_confirmation: bool = False
    ) -> dict:
        """Place an order using a valid preview confirmation ID."""
        return await request(
            "POST", "/orders/place",
            {
                "confirmation_id": confirmation_id,
                "additional_confirmation": additional_confirmation
            }
        )

    @tool
    async def track_order(order_id: int) -> dict:
        """Track an order belonging to the user."""
        return await request("GET", f"/orders/{order_id}")

    @tool
    async def cancel_order(order_id: int) -> dict:
        """Cancel an eligible user order."""
        return await request(
            "POST", f"/orders/{order_id}/cancel"
        )

    @tool
    async def get_order_history() -> dict:
        """Get the user's previous orders."""
        return await request("GET", "/orders/")

    @tool
    def hello_genie() -> str:
        """Check whether Twiggy Genie is running."""
        return "Hello! Twiggy Genie is running."

    @tool
    async def get_profile() -> dict:
        """Get the user's food preferences and delivery details."""
        return await request("GET", "/users/profile")

    @tool
    async def update_profile(
        diet: str = None,
        allergens: list[str] = None,
        city: str = None,
        budget: float = None,
        address: str = None
    ) -> dict:
        """Update food preferences, budget or delivery address."""
        data = {
            "diet": diet,
            "allergens": allergens,
            "city": city,
            "budget": budget,
            "address": address
        }
        data = {k: v for k, v in data.items() if v is not None}

        if not data:
            raise ValueError("Provide at least one field to update.")

        return await request("PUT", "/users/profile", data)

    return [
        search_restaurants,
        get_menu,
        add_to_cart,
        view_cart,
        preview_order,
        place_order,
        track_order,
        cancel_order,
        get_order_history,
        hello_genie,
        get_profile,
        update_profile
    ]

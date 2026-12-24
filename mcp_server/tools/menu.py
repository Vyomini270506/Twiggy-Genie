import httpx
import os
from dotenv import load_dotenv
load_dotenv()

BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000")


async def get_menu(restaurant_id: str) -> dict:
    """Get the menu of a restaurant using its restaurant ID."""

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{BACKEND_URL}/restaurants/{restaurant_id}/menu"
        )

        response.raise_for_status()

        return response.json()
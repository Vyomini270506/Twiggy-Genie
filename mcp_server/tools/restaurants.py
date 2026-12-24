import os
import httpx
from pathlib import Path
from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(ENV_PATH)

BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000")


async def search_restaurants(
    city: str | None = None,
    cuisine: str | None = None,
    min_rating: float | None = None,
    only_open: bool = True
) -> dict:

    params = {
        "city": city,
        "cuisine": cuisine,
        "min_rating": min_rating,
        "only_open": only_open
    }

    params = {
        key: value
        for key, value in params.items()
        if value is not None
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(
            f"{BACKEND_URL}/restaurants/search",
            params=params
        )
        response.raise_for_status()
        return response.json()
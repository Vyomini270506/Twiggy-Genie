import os
from dotenv import load_dotenv
load_dotenv()
import httpx
from mcp.server.fastmcp import FastMCP

# FastAPI backend URL

BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000")


async def search_restaurants(
    city: str | None = None,
    cuisine: str | None = None,
    min_rating: float | None = None,
    only_open: bool = True
) -> dict:
    """
    Search restaurants using city, cuisine, rating
    and availability filters.
    """

    params = {
        "city": city,
        "cuisine": cuisine,
        "min_rating": min_rating,
        "only_open": only_open
    }

    # Remove filters that were not provided
    params = {
        key: value
        for key, value in params.items()
        if value is not None
    }

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{BACKEND_URL}/restaurants/search",
            params=params
        )

        response.raise_for_status()

        return response.json()


"""
- httpx: Allows our MCP server to make HTTP requests to FastAPI.
- BACKEND_URL: Your existing backend runs on port 8000.
- params: Contains the search filters.
- AsyncClient: Sends an asynchronous HTTP request.
- response.json(): Returns the restaurant results.
"""
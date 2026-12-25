
import os
import time
import hashlib
import asyncio
from pathlib import Path
from dotenv import load_dotenv
from langchain_mcp_adapters.client import MultiServerMCPClient

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(ENV_PATH)

MCP_SERVER_URL = os.getenv(
    "MCP_SERVER_URL",
    "http://127.0.0.1:8001/mcp"
)

# Cache discovered tools per authenticated user token.
_tools_cache = {}
_cache_lock = asyncio.Lock()

CACHE_TTL = 300  # 5 minutes


async def get_mcp_tools(access_token: str):

    if not access_token:
        raise ValueError("An MCP access token is required.")

    cache_key = hashlib.sha256(
        access_token.encode()
    ).hexdigest()

    async with _cache_lock:

        cached = _tools_cache.get(cache_key)

        if cached and time.monotonic() - cached["time"] < CACHE_TTL:
            print("MCP tools: Using cached tools")
            return cached["tools"]

        print("MCP tools: Discovering tools...")

        client = MultiServerMCPClient(
            {
                "twiggy": {
                    "transport": "http",
                    "url": MCP_SERVER_URL,
                    "headers": {
                        "Authorization": f"Bearer {access_token}"
                    },
                }
            }
        )

        tools = await client.get_tools()

        if not tools:
            raise RuntimeError("No tools found on the Twiggy MCP server.")

        _tools_cache[cache_key] = {
            "tools": tools,
            "client": client,
            "time": time.monotonic()
        }

        # Prevent unlimited cache growth.
        if len(_tools_cache) > 100:
            oldest_key = min(
                _tools_cache,
                key=lambda key: _tools_cache[key]["time"]
            )
            del _tools_cache[oldest_key]

        return tools

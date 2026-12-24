
import os
from pathlib import Path

from dotenv import load_dotenv
from langchain_mcp_adapters.client import MultiServerMCPClient

# Load environment variables
PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_ROOT / "backend" / ".env")

# Existing Twiggy MCP server
MCP_SERVER_URL = os.getenv(
    "MCP_SERVER_URL",
    "http://127.0.0.1:8001/mcp"
)


async def get_mcp_tools(access_token: str):
    """
    Connect Genie to the existing Twiggy MCP server.

    Reuses existing MCP tools for:
    - Restaurant search
    - Menu lookup
    - Cart management
    - Order placement and tracking
    - User profile management
    """

    if not access_token:
        raise ValueError("An MCP access token is required.")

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

    return tools

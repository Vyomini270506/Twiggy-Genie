"""connection between Genie and your existing MCP server."""
"""mcp_client.py does NOT decide which tool to call."""

import os
from langchain_mcp_adapters.client import MultiServerMCPClient

# Existing local MCP server endpoint
MCP_SERVER_URL = os.getenv(
    "MCP_SERVER_URL",
    "http://127.0.0.1:8001/mcp"
)


async def get_mcp_tools(access_token: str):
    """
    Connect to Twiggy Genie's MCP server.

    Why:
    - Reuses existing MCP tools instead of rewriting them.
    - Passes the user's OAuth access token.
    - Allows the agent to invoke restaurant, menu,
      cart and order tools.
    """

    client = MultiServerMCPClient(
        {
            "twiggy": {
                "transport": "http",
                "url": MCP_SERVER_URL,
                "headers": {
                    "Authorization": f"Bearer {access_token}"
                }
            }
        }
    )

    # Retrieve all tools registered on the MCP server
    tools = await client.get_tools()

    return tools


import httpx

from mcp.server.fastmcp import Context

BACKEND_URL = "http://127.0.0.1:8000"


def get_auth_headers(ctx: Context) -> dict:
    """Extract the user's bearer token from the MCP request."""

    request = ctx.request_context.request

    if request is None:
        raise ValueError("MCP request context is unavailable")

    authorization = request.headers.get("authorization")

    if not authorization or not authorization.startswith("Bearer "):
        raise ValueError("Missing bearer token. Please authenticate first.")

    return {"Authorization": authorization}


async def backend_request(
    ctx: Context,
    method: str,
    endpoint: str,
    json_data: dict = None
):
    """Send an authenticated request to the FastAPI backend."""

    headers = get_auth_headers(ctx)

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.request(
            method=method,
            url=f"{BACKEND_URL}{endpoint}",
            headers=headers,
            json=json_data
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

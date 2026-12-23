
import os
import httpx

from dotenv import load_dotenv
from mcp.server.fastmcp import Context
from mcp.server.auth.provider import AccessToken, TokenVerifier

load_dotenv()

BACKEND_URL = "http://127.0.0.1:8000"


class TwiggyTokenVerifier(TokenVerifier):
    """
    MCP calls verify_token for incoming bearer tokens.

    FastAPI checks the token against PostgreSQL and returns
    its client, scopes and intended MCP resource.
    """

    async def verify_token(self, token: str) -> AccessToken | None:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(
                    f"{BACKEND_URL}/oauth/introspect",
                    json={"token": token}
                )

            if response.status_code != 200:
                return None

            data = response.json()

            if not data.get("active"):
                return None

            return AccessToken(
                token=token,
                client_id=data["client_id"],
                scopes=data["scopes"],
                resource=data["resource"]
            )

        except (httpx.HTTPError, KeyError, ValueError):
            return None


# Extract the authenticated user's token from the MCP request.
def get_auth_headers(ctx: Context) -> dict:
    request = ctx.request_context.request

    if request is None:
        raise ValueError("MCP request context is unavailable")

    authorization = request.headers.get("authorization")

    if not authorization or not authorization.startswith("Bearer "):
        raise ValueError("Missing bearer token")

    return {"Authorization": authorization}


# Forward authenticated MCP tool requests to the existing FastAPI backend.
async def backend_request(
    ctx: Context,
    method: str,
    endpoint: str,
    json_data: dict = None
):
    headers = get_auth_headers(ctx)

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.request(
            method,
            f"{BACKEND_URL}{endpoint}",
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

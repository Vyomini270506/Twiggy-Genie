
import os
import httpx

from pathlib import Path
from dotenv import load_dotenv
from jose import jwt, JWTError

from mcp.server.fastmcp import Context
from mcp.server.auth.provider import AccessToken, TokenVerifier


# Load the same environment file used by the MCP server.
PROJECT_ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = PROJECT_ROOT / "backend" / ".env"
load_dotenv(ENV_PATH)

BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000")
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = "HS256"
MCP_RESOURCE_URL = os.getenv("MCP_RESOURCE_URL")


class TwiggyTokenVerifier(TokenVerifier):

    async def verify_token(self, token: str) -> AccessToken | None:

        # 1. First try existing OAuth authentication.
        # This preserves Claude and other external MCP clients.
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(
                    f"{BACKEND_URL}/oauth/introspect",
                    json={"token": token}
                )

            if response.status_code == 200:
                data = response.json()

                if data.get("active"):
                    return AccessToken(
                        token=token,
                        client_id=data["client_id"],
                        scopes=data["scopes"],
                        resource=data["resource"]
                    )

        except (httpx.HTTPError, KeyError, ValueError):
            pass

        # 2. Fall back to website JWT authentication for Genie.
        if not JWT_SECRET_KEY or not MCP_RESOURCE_URL:
            return None

        try:
            payload = jwt.decode(
                token,
                JWT_SECRET_KEY,
                algorithms=[JWT_ALGORITHM]
            )

            user_id = payload.get("sub")

            if not user_id or not str(user_id).isdigit():
                return None

            return AccessToken(
                token=token,
                client_id=f"twiggy-web-user-{user_id}",
                scopes=[],
                resource=MCP_RESOURCE_URL
            )

        except (JWTError, ValueError, TypeError):
            return None


def get_auth_headers(ctx: Context) -> dict:
    request = ctx.request_context.request

    if request is None:
        raise ValueError("MCP request context is unavailable")

    authorization = request.headers.get("authorization")

    if not authorization or not authorization.startswith("Bearer "):
        raise ValueError("Missing bearer token")

    return {"Authorization": authorization}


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

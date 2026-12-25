"""
- auth.py — Existing signup, login, password hashing and JWT authentication.
- oauth.py — OAuth authorization, consent, authorization codes, token exchange and refresh.

l Authlib — it provides OAuth utilities we'll use for authorization flows.
"""


import os
import html
from urllib.parse import parse_qs, urlencode

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Request, HTTPException
from fastapi.responses import JSONResponse, HTMLResponse, RedirectResponse
from sqlalchemy.orm import Session

from dotenv import load_dotenv

from routes.dependencies import get_db
from routes.auth import verify_password
from models.users import User

from services.oauth_service import (
    register_oauth_client,
    get_oauth_client,
    save_authorization_code,
    verify_authorization_code,
    create_oauth_tokens,
    verify_access_token,
    refresh_oauth_tokens
)

load_dotenv()

router = APIRouter()

ISSUER = os.getenv("OAUTH_ISSUER_URL", "").rstrip("/")
RESOURCE = os.getenv("MCP_RESOURCE_URL", "")


# Parse application/x-www-form-urlencoded requests.
async def read_form(request: Request):
    body = (await request.body()).decode()
    parsed = parse_qs(body)
    return {key: values[0] for key, values in parsed.items()}


# OAuth authorization-server discovery.
@router.get("/.well-known/oauth-authorization-server")
def oauth_metadata():
    return {
        "issuer": ISSUER,
        "authorization_endpoint": f"{ISSUER}/oauth/authorize",
        "token_endpoint": f"{ISSUER}/oauth/token",
        "registration_endpoint": f"{ISSUER}/oauth/register",
        "introspection_endpoint": f"{ISSUER}/oauth/introspect",
        "response_types_supported": ["code"],
        "grant_types_supported": [
            "authorization_code",
            "refresh_token"
        ],
        "token_endpoint_auth_methods_supported": ["none"],
        "code_challenge_methods_supported": ["S256"],
        "scopes_supported": ["twiggy:tools"],
        "authorization_response_iss_parameter_supported": True
    }


# Dynamic Client Registration.
# Claude sends its name and callback URLs and receives a client_id.
@router.post("/oauth/register")
async def register_client(request: Request, db: Session = Depends(get_db)):
    data = await request.json()

    redirect_uris = data.get("redirect_uris", [])

    if not redirect_uris or not isinstance(redirect_uris, list):
        raise HTTPException(400, "redirect_uris is required")

    client_info = {
        "client_name": data.get("client_name", "MCP Client"),
        "redirect_uris": redirect_uris,
        "grant_types": ["authorization_code", "refresh_token"],
        "response_types": ["code"],
        "token_endpoint_auth_method": "none"
    }

    client = register_oauth_client(db, client_info)

    return JSONResponse(
        status_code=201,
        content={
            "client_id": client.client_id,
            "client_name": client_info["client_name"],
            "redirect_uris": redirect_uris,
            "grant_types": client_info["grant_types"],
            "response_types": client_info["response_types"],
            "token_endpoint_auth_method": "none"
        }
    )


# Authorization endpoint.
# First GET displays the login/approval page.
@router.get("/oauth/authorize")
def authorize_page(request: Request, db: Session = Depends(get_db)):
    params = dict(request.query_params)

    client = get_oauth_client(db, params.get("client_id", ""))

    if not client:
        raise HTTPException(400, "Unknown OAuth client")

    if params.get("response_type") != "code":
        raise HTTPException(400, "Only response_type=code is supported")

    if params.get("redirect_uri") not in client.client_info.get("redirect_uris", []):
        raise HTTPException(400, "Invalid redirect URI")

    if params.get("code_challenge_method") != "S256":
        raise HTTPException(400, "PKCE S256 is required")

    if not params.get("code_challenge") or not params.get("state"):
        raise HTTPException(400, "Missing PKCE challenge or state")
    
    print("RECEIVED RESOURCE:", repr(params.get("resource")))
    print("EXPECTED RESOURCE:", repr(RESOURCE))
    
    if params.get("resource") != RESOURCE:
        raise HTTPException(400, "Invalid resource")

    # Preserve OAuth parameters in hidden form fields.
    hidden_fields = "".join(
        f'<input type="hidden" name="{html.escape(k)}" '
        f'value="{html.escape(v)}">'
        for k, v in params.items()
    )

    page = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <title>Twiggy Genie Authorization</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
            body {{ font-family: Arial; max-width: 420px; margin: 70px auto;
                    padding: 20px; background: #f7f7f7; }}
            form {{ background: white; padding: 25px; border-radius: 12px; }}
            input {{ width: 100%; padding: 12px; margin: 10px 0;
                     box-sizing: border-box; }}
            button {{ width: 100%; padding: 12px; background: #222;
                     color: white; border: 0; cursor: pointer; }}
        </style>
    </head>
    <body>
        <form method="POST" action="/oauth/authorize">
            <h2>Twiggy Genie</h2>
            <p>Log in and approve access for
               <b>{html.escape(client.client_info.get("client_name", "MCP Client"))}</b>.
            </p>
            {hidden_fields}
            <label>Email</label>
            <input type="email" name="email" required>
            <label>Password</label>
            <input type="password" name="password" required>
            <button type="submit" name="approve" value="yes">
                Log in and approve
            </button>
        </form>
    </body>
    </html>
    """

    return HTMLResponse(page)


# Login and approval.
# After successful login, issue a one-time authorization code.
@router.post("/oauth/authorize")
async def authorize_user(request: Request, db: Session = Depends(get_db)):
    data = await read_form(request)

    client = get_oauth_client(db, data.get("client_id", ""))

    if not client:
        raise HTTPException(400, "Unknown OAuth client")

    redirect_uri = data.get("redirect_uri")

    if redirect_uri not in client.client_info.get("redirect_uris", []):
        raise HTTPException(400, "Invalid redirect URI")

    if data.get("resource") != RESOURCE:
        raise HTTPException(400, "Invalid resource")

    if data.get("code_challenge_method") != "S256":
        raise HTTPException(400, "PKCE S256 is required")

    # Verify the existing Twiggy Genie user account.
    user = db.query(User).filter(
        User.email == data.get("email")
    ).first()

    if not user or not verify_password(
        data.get("password", ""),
        user.password
    ):
        raise HTTPException(401, "Incorrect email or password")

    if data.get("approve") != "yes":
        raise HTTPException(403, "Authorization was not approved")

    scopes = data.get("scope", "twiggy:tools").split()

    if any(scope != "twiggy:tools" for scope in scopes):
        raise HTTPException(400, "Unsupported scope")

    code = save_authorization_code(
        db=db,
        client_id=client.client_id,
        user_id=user.id,
        redirect_uri=redirect_uri,
        scopes=scopes,
        code_challenge=data["code_challenge"],
        resource=RESOURCE
    )

    callback = redirect_uri + "?" + urlencode({
        "code": code,
        "state": data.get("state", ""),
        "iss": ISSUER
    })

    return RedirectResponse(callback, status_code=302)


# Token endpoint.
# Exchanges authorization codes or refresh tokens for access tokens.
@router.post("/oauth/token")
async def token_endpoint(request: Request, db: Session = Depends(get_db)):
    data = await read_form(request)

    grant_type = data.get("grant_type")
    client_id = data.get("client_id")
    resource = data.get("resource")

    client = get_oauth_client(db, client_id or "")

    if not client:
        return JSONResponse(
            {"error": "invalid_client"},
            status_code=401
        )

    if resource != RESOURCE:
        return JSONResponse(
            {"error": "invalid_target"},
            status_code=400
        )

    if grant_type == "authorization_code":
        record = verify_authorization_code(
            db=db,
            raw_code=data.get("code", ""),
            client_id=client_id,
            redirect_uri=data.get("redirect_uri", ""),
            code_verifier=data.get("code_verifier", "")
        )

        if not record:
            return JSONResponse(
                {"error": "invalid_grant"},
                status_code=400
            )

        if record.resource != resource:
            return JSONResponse(
                {"error": "invalid_target"},
                status_code=400
            )

        result = create_oauth_tokens(
            db=db,
            client_id=client_id,
            user_id=record.user_id,
            scopes=record.scopes,
            resource=record.resource
        )

        return result

    if grant_type == "refresh_token":
        result = refresh_oauth_tokens(
            db=db,
            raw_refresh_token=data.get("refresh_token", ""),
            client_id=client_id
        )

        if not result:
            return JSONResponse(
                {"error": "invalid_grant"},
                status_code=400
            )

        return result

    return JSONResponse(
        {"error": "unsupported_grant_type"},
        status_code=400
    )


# Token introspection used by the MCP server.
# Only active, unexpired access tokens are accepted.
@router.post("/oauth/introspect")
def introspect_token(data: dict, db: Session = Depends(get_db)):
    record = verify_access_token(db, data.get("token", ""))

    if not record:
        return {"active": False}

    return {
        "active": True,
        "client_id": record.client_id,
        "scopes": record.scopes,
        "resource": record.resource,
        "sub": str(record.user_id)
    }


"""
1. Created four database tables to store OAuth information.
2. Created routes/oauth.py.
3. Added one metadata endpoint that tells Claude where OAuth endpoints will eventually exist.
4. Registered that router in main.py.
"""
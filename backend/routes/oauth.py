"""
- auth.py — Existing signup, login, password hashing and JWT authentication.
- oauth.py — OAuth authorization, consent, authorization codes, token exchange and refresh.

l Authlib — it provides OAuth utilities we'll use for authorization flows.
"""


from fastapi import APIRouter

router = APIRouter()

"""
1. Created four database tables to store OAuth information.
2. Created routes/oauth.py.
3. Added one metadata endpoint that tells Claude where OAuth endpoints will eventually exist.
4. Registered that router in main.py.
"""
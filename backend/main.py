
import os

from dotenv import load_dotenv
from fastapi import FastAPI
from starlette.middleware.sessions import SessionMiddleware

# Load backend environment variables.
load_dotenv()

# Existing API routers.
from routes.restaurants import router as restaurant_router
from routes.auth import router as auth_router
from routes.users import router as user_router
from routes.dishes import router as dish_router
from routes.cart import router as cart_router
from routes.orders import router as order_router
from routes.group_orders import router as group_order_router
# New OAuth router.
from routes.oauth import router as oauth_router


app = FastAPI(title="Twiggy Genie API")
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://twiggygenie-lyart.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Existing application routes.
app.include_router(auth_router, prefix="/api", tags=["Authentication"])
app.include_router(restaurant_router, prefix="/restaurants", tags=["Restaurants"])
app.include_router(user_router, prefix="/users", tags=["Users"])
app.include_router(dish_router, prefix="/dishes", tags=["Dishes"])
app.include_router(cart_router, prefix="/cart", tags=["Cart"])
app.include_router(order_router, prefix="/orders", tags=["Orders"])
app.include_router(group_order_router, prefix="/group-orders", tags=["Group Orders"])
# OAuth endpoints are registered at /oauth/...
# Discovery is registered at /.well-known/oauth-authorization-server.
app.include_router(oauth_router, tags=["OAuth"])

# Session middleware retained for browser-based authorization flows.
app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ["SESSION_SECRET"]
)


@app.get("/")
def home():
    return {"message": "Twiggy Genie API is running!"}

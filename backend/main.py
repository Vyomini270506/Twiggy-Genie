from fastapi import FastAPI
import os
from dotenv import load_dotenv
load_dotenv()
from routes.restaurants import router as restaurant_router
from routes.auth import router as auth_router
from routes.users import router as user_router
from routes.dishes import router as dish_router
from routes.cart import router as cart_router
from routes.orders import router as order_router
from routes.oauth import router as oauth_router
from starlette.middleware.sessions import SessionMiddleware
app = FastAPI(title="Twiggy Genie API")
app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ["SESSION_SECRET"]
)
"""
It lets FastAPI remember the login session while the browser moves between OAuth login, approval, and redirect back to Claude.
"""
app.include_router(auth_router, prefix="/api", tags=["Authentication"])
app.include_router(restaurant_router, prefix="/restaurants", tags=["Restaurants"])
app.include_router(user_router, prefix="/users", tags=["Users"])
app.include_router(dish_router, prefix="/dishes", tags=["Dishes"])
app.include_router(cart_router, prefix="/cart", tags=["Cart"])
app.include_router(order_router, prefix="/orders", tags=["Orders"])
app.include_router(oauth_router, tags=["OAuth"])
"""
This makes our OAuth endpoints available at root paths such as /authorize and /token, matching the URLs advertised in the metadata.
"""
@app.get("/")
def home():
    return {"message": "Twiggy Genie API is running!"}
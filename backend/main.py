from fastapi import FastAPI

from routes.restaurants import router as restaurant_router
from routes.auth import router as auth_router
from routes.users import router as user_router
from routes.dishes import router as dish_router
from routes.cart import router as cart_router
from routes.orders import router as order_router

app = FastAPI(title="Twiggy Genie API")

app.include_router(auth_router, prefix="/api", tags=["Authentication"])
app.include_router(restaurant_router, prefix="/restaurants", tags=["Restaurants"])
app.include_router(user_router, prefix="/users", tags=["Users"])
app.include_router(dish_router, prefix="/dishes", tags=["Dishes"])
app.include_router(cart_router, prefix="/cart", tags=["Cart"])
app.include_router(order_router, prefix="/orders", tags=["Orders"])


@app.get("/")
def home():
    return {"message": "Twiggy Genie API is running!"}
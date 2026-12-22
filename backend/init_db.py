from database import engine, Base
from models.restaurants import Restaurant
from models.dishes import Dish
from models.users import User
from models.user_profiles import UserProfile
from models.cart_items import CartItem
from models.carts import Cart
from models.order_confirmations import OrderConfirmation
from models.order_items import OrderItem
from models.order_status_history import OrderStatusHistory
from models.orders import Order
from models.oauth import (
    OAuthClient,
    OAuthAuthorizationRequest,
    OAuthAuthorizationCode,
    OAuthToken
)
Base.metadata.create_all(bind=engine)
print("Tables created successfully!")
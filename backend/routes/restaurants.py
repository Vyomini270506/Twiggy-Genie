from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def get_restaurants():
    return {"message": "Fetching restaurants"}
"""This will expose Twiggy Genie through a FastAPI endpoint so the frontend can send messages to the agent."""
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

from genie_agent.agent import run_agent

# Create the Genie Agent API
app = FastAPI(title="Twiggy Genie Agent API")

# Allow requests from the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request structure expected from the frontend
class ChatRequest(BaseModel):
    message: str
    chat_history: Optional[list[dict]] = []


@app.get("/")
def home():
    return {"message": "Twiggy Genie Agent is running!"}


@app.post("/chat")
async def chat(
    request: ChatRequest,
    authorization: Optional[str] = Header(default=None)
):
    # Extract the OAuth access token
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Authentication token missing"
        )

    access_token = authorization.split(" ", 1)[1]

    try:
        # Pass the message, token and conversation history to Genie
        response = await run_agent(
            user_message=request.message,
            access_token=access_token,
            chat_history=request.chat_history
        )

        return {"response": response}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

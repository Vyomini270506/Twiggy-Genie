
from typing import Optional

from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from genie_agent.agent import run_agent


app = FastAPI(title="Twiggy Genie Agent API")


# Frontend CORS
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


class ChatRequest(BaseModel):
    message: str
    chat_history: list[dict] = Field(default_factory=list)


@app.get("/")
def home():
    return {
        "message": "Twiggy Genie Agent is running!",
        "status": "active",
    }


@app.post("/chat")
async def chat(
    request: ChatRequest,
    authorization: Optional[str] = Header(default=None),
):
    if not request.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty.",
        )

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Authentication token missing.",
        )

    access_token = authorization.split(" ", 1)[1].strip()

    try:
        result = await run_agent(
            user_message=request.message,
            access_token=access_token,
            chat_history=request.chat_history,
        )

        return {
            "response": result["response"],
            "chat_history": result["chat_history"],
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        print(f"Genie Agent Error: {e}")
        raise HTTPException(
            status_code=500,
            detail="Genie encountered an error. Please try again.",
        )

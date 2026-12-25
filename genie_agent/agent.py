
from langchain.agents import create_agent

from genie_agent.llm import llm
from genie_agent.prompts import SYSTEM_PROMPT
from genie_agent.mcp_client import get_mcp_tools
import time

def extract_text(content):
    """Convert Gemini/LangChain response content into displayable text."""

    if isinstance(content, str):
        return content

    if isinstance(content, list):
        parts = []

        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict):
                if block.get("type") == "text":
                    parts.append(block.get("text", ""))
                elif block.get("text"):
                    parts.append(block["text"])

        return "\n".join(part for part in parts if part)

    if isinstance(content, dict):
        return content.get("text", "")

    return ""



async def run_agent(user_message: str, access_token: str, chat_history=None):

    if not user_message or not user_message.strip():
        raise ValueError("User message cannot be empty.")

    if not access_token:
        raise ValueError("User authentication is required.")

    print("\n========== TWIGGY GENIE ==========")
    print("User:", user_message)

    # 1. MCP tool discovery
    start = time.perf_counter()
    tools = await get_mcp_tools(access_token)
    print("MCP discovery:", round(time.perf_counter() - start, 2), "sec")

    print("MCP tools discovered:", [tool.name for tool in tools])

    # 2. Agent creation
    start = time.perf_counter()
    agent = create_agent(
        model=llm,
        tools=tools,
        system_prompt=SYSTEM_PROMPT
    )
    print("Agent creation:", round(time.perf_counter() - start, 2), "sec")

    # 3. Prepare conversation
    messages = list(chat_history or [])
    messages.append({
        "role": "user",
        "content": user_message.strip()
    })

    # 4. Execute agent
    start = time.perf_counter()
    result = await agent.ainvoke({"messages": messages})
    print("LLM + tool execution:", round(time.perf_counter() - start, 2), "sec")

    returned_messages = result.get("messages", [])

    # Find final AI response
    assistant_response = ""

    for msg in reversed(returned_messages):
        if getattr(msg, "type", None) != "ai":
            continue

        text = extract_text(getattr(msg, "content", ""))

        if text.strip():
            assistant_response = text.strip()
            break

    if not assistant_response:
        raise RuntimeError("Gemini did not return a final text response.")

    # Serialize conversation history
    serializable_history = []

    for msg in returned_messages:
        msg_type = getattr(msg, "type", None)

        if msg_type not in ("human", "ai"):
            continue

        content = extract_text(getattr(msg, "content", ""))

        if content.strip():
            serializable_history.append({
                "role": "user" if msg_type == "human" else "assistant",
                "content": content
            })

    print("GENIE FINAL RESPONSE:", assistant_response)
    print("=================================\n")

    return {
        "response": assistant_response,
        "chat_history": serializable_history
    }


import asyncio
import json
import time

from langchain_core.messages import HumanMessage, AIMessage, ToolMessage

from genie_agent.llm import llm
from genie_agent.prompts import SYSTEM_PROMPT
from genie_agent.mcp_client import get_mcp_tools


def extract_text(content):
    if isinstance(content, str):
        return content

    if isinstance(content, list):
        return "\n".join(
            block.get("text", "") if isinstance(block, dict)
            else str(block)
            for block in content
        )

    if isinstance(content, dict):
        return content.get("text", "")

    return ""


async def run_agent(user_message, access_token, chat_history=None):

    if not user_message or not user_message.strip():
        raise ValueError("User message cannot be empty.")

    if not access_token:
        raise ValueError("User authentication is required.")

    total_start = time.perf_counter()

    print("\n========== TWIGGY GENIE ==========")
    print("User:", user_message)

    # 1. Get cached MCP tools
    start = time.perf_counter()
    tools = await get_mcp_tools(access_token)
    tool_map = {tool.name: tool for tool in tools}

    print("MCP discovery:", round(time.perf_counter() - start, 2))

    # 2. Prepare conversation
    messages = [
        HumanMessage(content=m["content"])
        if m["role"] == "user"
        else AIMessage(content=m["content"])
        for m in (chat_history or [])
        if m.get("role") in ("user", "assistant")
    ]

    messages.append(HumanMessage(content=user_message.strip()))

    model = llm.bind_tools(tools)

    # 3. Execute at most 3 model/tool rounds
    for iteration in range(3):

        start = time.perf_counter()

        response = await model.ainvoke([
            ("system", SYSTEM_PROMPT),
            *messages
        ])

        print(
            f"Gemini call {iteration + 1}:",
            round(time.perf_counter() - start, 2),
            "sec"
        )

        messages.append(response)

        if not response.tool_calls:
            answer = extract_text(response.content).strip()

            if not answer:
                raise RuntimeError("Gemini returned an empty response.")

            break

        # 4. Execute independent tool calls concurrently
        async def execute_tool(call):
            name = call["name"]

            if name not in tool_map:
                raise RuntimeError(f"Unknown tool: {name}")

            start = time.perf_counter()

            result = await tool_map[name].ainvoke(
                call.get("args", {})
            )

            print(
                f"Tool {name}:",
                round(time.perf_counter() - start, 2),
                "sec"
            )

            return ToolMessage(
                content=json.dumps(result, default=str),
                tool_call_id=call["id"]
            )

        results = await asyncio.gather(
            *(execute_tool(call) for call in response.tool_calls)
        )

        messages.extend(results)

    else:
        raise RuntimeError("Genie exceeded its maximum tool iterations.")

    # 5. Serialize history
    serializable_history = []

    for msg in messages:
        if isinstance(msg, HumanMessage):
            role = "user"
        elif isinstance(msg, AIMessage):
            role = "assistant"
        else:
            continue

        content = extract_text(msg.content)

        if content.strip():
            serializable_history.append({
                "role": role,
                "content": content
            })

    print("Total time:", round(time.perf_counter() - total_start, 2))
    print("GENIE FINAL RESPONSE:", answer)
    print("=================================\n")

    return {
        "response": answer,
        "chat_history": serializable_history
    }

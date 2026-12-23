from langchain.agents import create_agent
from genie_agent.llm import llm
from genie_agent.prompts import SYSTEM_PROMPT
from genie_agent.mcp_client import get_mcp_tools

async def run_agent(user_message: str, access_token: str, chat_history=None):
    """
    Runs Twiggy Genie for one user request.

    1. Fetches available tools from the MCP server.
    2. Creates a LangGraph ReAct agent.
    3. Sends the user's message and conversation history.
    4. Lets Gemini decide when to invoke MCP tools.
    5. Returns the final response.
    """

    # Fetch MCP tools using the user's OAuth token
    tools = await get_mcp_tools(access_token)

    # Create the LangGraph agent
    agent = create_agent(
        model=llm,
        tools=tools,
        prompt=SYSTEM_PROMPT
    )

    # Preserve previous conversation messages
    messages = chat_history or []

    # Add the current user message
    messages.append({
        "role": "user",
        "content": user_message
    })

    # Execute the agent
    result = await agent.ainvoke({
        "messages": messages
    })

    # Extract Gemini's final response
    final_message = result["messages"][-1]

    return final_message.content

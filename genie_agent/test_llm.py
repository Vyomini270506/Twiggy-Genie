import asyncio
from genie_agent.llm import llm

async def main():
    response = await llm.ainvoke("Introduce yourself as Twiggy Genie in one sentence.")
    print(response.content)

asyncio.run(main())
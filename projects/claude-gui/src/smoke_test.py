import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage

async def main():
    async for m in query(
        prompt="Reply with the single word: pong",
        options=ClaudeAgentOptions(max_turns=1, allowed_tools=[]),
    ):
        if isinstance(m, ResultMessage):
            print("RESULT:", m.result)

asyncio.run(main())
# `workspace-ai` (Python)

Python AI wrappers for [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard).

Thin wrappers around the **Vercel AI SDK for Python** ([`ai` on PyPI](https://pypi.org/project/ai/), docs: [AI Gateway / AI SDK Python](https://vercel.com/docs/ai-gateway/sdks-and-apis/ai-sdk-python)).

Managed with **uv**.

## Setup

```bash
cd modules/ai-py
uv sync
export AI_GATEWAY_API_KEY=…
```

## Usage

```python
import asyncio
from workspace_ai import AiChatMessage, VercelAiClient

async def main() -> None:
    client = VercelAiClient(default_model="openai/gpt-4o-mini")
    text = await client.generate(
        messages=[AiChatMessage(role="user", content="Hello")],
    )
    print(text)

    async for chunk in client.stream_text(
        messages=[AiChatMessage(role="user", content="Say hi")],
    ):
        print(chunk, end="", flush=True)

asyncio.run(main())
```

Or call the SDK directly:

```python
import ai

model = ai.get_model("anthropic/claude-sonnet-4")
async with ai.stream(model, [ai.user_message("Hello")]) as stream:
    async for event in stream:
        if isinstance(event, ai.events.TextDelta):
            print(event.chunk, end="", flush=True)
```

## From another uv project

```bash
uv add --editable ../ai-py
```

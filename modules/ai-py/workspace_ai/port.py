"""Thin helpers around the Vercel AI SDK for Python (`ai` package)."""

from __future__ import annotations

from dataclasses import dataclass
from typing import AsyncIterator, Literal

import ai

Role = Literal["system", "user", "assistant"]


@dataclass(frozen=True)
class AiChatMessage:
    role: Role
    content: str


def to_ai_messages(messages: list[AiChatMessage]) -> list:
    """Map workspace messages to `ai.*_message` helpers."""
    out = []
    for m in messages:
        if m.role == "system":
            out.append(ai.system_message(m.content))
        elif m.role == "assistant":
            out.append(ai.assistant_message(m.content))
        else:
            out.append(ai.user_message(m.content))
    return out


class VercelAiClient:
    """
    Port-shaped wrapper over Vercel AI SDK for Python.

    Auth: `AI_GATEWAY_API_KEY` (AI Gateway is the default route).
    Model IDs: e.g. `anthropic/claude-sonnet-4`, `openai/gpt-4o-mini`.
    """

    def __init__(self, *, default_model: str = "openai/gpt-4o-mini") -> None:
        self.default_model = default_model

    def get_model(self, model: str | None = None):
        return ai.get_model(model or self.default_model)

    async def generate(
        self,
        *,
        messages: list[AiChatMessage],
        model: str | None = None,
    ) -> str:
        """Collect a full text reply (consumes the stream)."""
        m = self.get_model(model)
        async with ai.stream(m, to_ai_messages(messages)) as stream:
            async for _event in stream:
                pass
            return stream.text or ""

    async def stream_text(
        self,
        *,
        messages: list[AiChatMessage],
        model: str | None = None,
    ) -> AsyncIterator[str]:
        """Yield text deltas as they arrive."""
        m = self.get_model(model)
        async with ai.stream(m, to_ai_messages(messages)) as stream:
            async for event in stream:
                if isinstance(event, ai.events.TextDelta):
                    yield event.chunk

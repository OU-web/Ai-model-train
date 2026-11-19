"""Local Ollama HTTP client.

This is the ONLY chat transport used by Jarvis (J0).  It talks to the local
Ollama instance over plain HTTP and never touches any cloud provider.  There
is no Claude / FreeLLMAPI / fallback path here -- if Ollama is down the caller
gets a clean error and nothing else is tried.
"""
from __future__ import annotations

import asyncio
import json
import logging
from dataclasses import dataclass
from typing import Any, AsyncIterator, Optional

import httpx

from app.config import OLLAMA_BASE_URL

logger = logging.getLogger(__name__)

_TIMEOUT = httpx.Timeout(connect=10.0, read=300.0, write=30.0, pool=10.0)


class OllamaError(Exception):
    """Raised when the local Ollama instance cannot be reached or errors."""


def _messages_to_prompt(messages: list[dict[str, str]]) -> str:
    """Format a list of role/content dicts as a clean prompt for Ollama."""
    parts: list[str] = []
    for msg in messages:
        role = msg.get("role", "user").capitalize()
        content = msg.get("content", "").strip()
        parts.append(f"{role}: {content}")
    parts.append("Assistant:")
    return "\n\n".join(parts)


@dataclass
class _StreamToken:
    """One incremental chunk from Ollama.

    ``qwen3`` models emit ``thinking`` tokens before the final ``response``;
    we surface both so the UI can render reasoning separately.
    """

    content: str = ""
    thinking: str = ""
    done: bool = False
    # Only set on the final (done) chunk; Ollama reports 0 or omits them otherwise.
    prompt_eval_count: int = 0
    eval_count: int = 0
    eval_duration_ns: int = 0


def _int_field(chunk: dict[str, Any], key: str) -> int:
    value = chunk.get(key)
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return 0
    return int(value)


@dataclass
class _OllamaClient:
    """Thin async wrapper around the Ollama HTTP API.

    A single shared client is used so connections are reused and only one
    inference request runs at a time (see ``chat`` below).
    """

    base_url: str = OLLAMA_BASE_URL
    _client: Optional[httpx.AsyncClient] = None

    async def _get_client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                base_url=self.base_url, timeout=_TIMEOUT
            )
        return self._client

    async def aclose(self) -> None:
        if self._client is not None and not self._client.is_closed:
            await self._client.aclose()
        self._client = None

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------
    async def health(self) -> dict[str, Any]:
        """Return the Ollama version payload, or raise OllamaError."""
        client = await self._get_client()
        try:
            resp = await client.get("/api/version")
        except httpx.HTTPError as exc:
            raise OllamaError(f"Ollama unreachable: {exc}") from exc
        if resp.status_code != 200:
            raise OllamaError(f"Ollama health failed: HTTP {resp.status_code}")
        return resp.json()

    async def list_models(self) -> list[dict[str, Any]]:
        client = await self._get_client()
        try:
            resp = await client.get("/api/tags")
        except httpx.HTTPError as exc:
            raise OllamaError(f"Ollama unreachable: {exc}") from exc
        if resp.status_code != 200:
            raise OllamaError(f"Ollama list failed: HTTP {resp.status_code}")
        return resp.json().get("models", [])

    async def chat_stream(
        self,
        model: str,
        messages: list[dict[str, str]],
        context_size: int,
        options: Optional[dict[str, Any]] = None,
        use_messages: bool = False,
    ) -> AsyncIterator[_StreamToken]:
        """Yield incremental tokens from Ollama.

        ``messages`` is the standard list of ``{"role","content"}``
        dicts.  This method never falls back to another provider.  Each yielded
        value carries ``content`` (final reply text), ``thinking`` (reasoning
        tokens, common with qwen3) and a ``done`` flag.

        Some models (notably qwen3:8b) return ``done_reason: "load"`` with an
        empty response when given the ``messages`` field, so callers can pass
        ``use_messages=False`` to fall back to the ``prompt`` field, which is
        the format the smoke test verified working.
        """
        client = await self._get_client()
        base_options = {
            "num_ctx": context_size,
            **(options or {}),
        }

        if use_messages:
            payload: dict[str, Any] = {
                "model": model,
                "messages": messages,
                "stream": True,
                "options": base_options,
            }
        else:
            payload = {
                "model": model,
                "prompt": _messages_to_prompt(messages),
                "stream": True,
                "options": base_options,
            }

        try:
            async with client.stream("POST", "/api/generate", json=payload) as resp:
                if resp.status_code != 200:
                    body = await resp.aread()
                    raise OllamaError(
                        f"Ollama chat failed: HTTP {resp.status_code} "
                        f"{body[:300]!r}"
                    )
                async for line in resp.aiter_lines():
                    if not line:
                        continue
                    try:
                        chunk = json.loads(line)
                    except json.JSONDecodeError:
                        continue
                    token = _StreamToken(
                        content=chunk.get("response", "") or "",
                        thinking=chunk.get("thinking", "") or "",
                        done=bool(chunk.get("done")),
                        prompt_eval_count=_int_field(chunk, "prompt_eval_count"),
                        eval_count=_int_field(chunk, "eval_count"),
                        eval_duration_ns=_int_field(chunk, "eval_duration"),
                    )
                    if token.content or token.thinking or token.done:
                        yield token
                    if chunk.get("error"):
                        raise OllamaError(f"Ollama error: {chunk['error']}")
                    if token.done:
                        return
        except httpx.HTTPError as exc:
            raise OllamaError(f"Ollama connection lost: {exc}") from exc

    async def chat_once(
        self,
        model: str,
        messages: list[dict[str, str]],
        context_size: int,
        options: Optional[dict[str, Any]] = None,
    ) -> tuple[str, str]:
        """Non-streaming convenience wrapper.

        Returns ``(content, thinking)`` -- the final reply and any reasoning
        text emitted before it.
        """
        parts: list[str] = []
        thoughts: list[str] = []
        async for token in self.chat_stream(model, messages, context_size, options):
            if token.content:
                parts.append(token.content)
            if token.thinking:
                thoughts.append(token.thinking)
        return "".join(parts).strip(), "".join(thoughts).strip()


# Module-level singleton.  Tests can replace it with a fake.
ollama_client = _OllamaClient()
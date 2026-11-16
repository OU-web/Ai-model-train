"""Jarvis (J0) conversation service.

Design rules:
- Local only.  The only chat transport is ``ollama_client``; there is no
  Claude / FreeLLMAPI / fallback path in this module.  If Ollama is down the
  caller gets a clean error and nothing else is attempted.
- One inference request at a time.  A module-level lock serialises chat so
  the 8B model is never loaded twice.
- The model unloads after ``idle_timeout_seconds`` of inactivity.  We ask
  Ollama to keep the model loaded for ``idle_timeout`` seconds via
  ``keep_alive``; after that the GPU is freed and the GUI keeps working.
- Conversation state is kept server-side so the UI can reload it.
"""
from __future__ import annotations

import asyncio
import logging
import time
import uuid
from dataclasses import dataclass, field
from typing import Optional

from app.config import (
    JARVIS_CONTEXT_SIZE,
    JARVIS_IDLE_TIMEOUT_SECONDS,
    JARVIS_MAX_HISTORY_TURNS,
    JARVIS_MODEL,
)
from app.models.schemas import (
    JarvisConversationState,
    JarvisMessage,
    Provider,
)
from app.services import ollama_client as ollama_client_module
from app.services.ollama_client import OllamaError

logger = logging.getLogger(__name__)


@dataclass
class _Conversation:
    conversation_id: str
    history: list[JarvisMessage] = field(default_factory=list)
    model: str = JARVIS_MODEL
    context_size: int = JARVIS_CONTEXT_SIZE
    last_activity: float = field(default_factory=time.monotonic)
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)

    def touch(self) -> None:
        self.last_activity = time.monotonic()

    def add(self, role: str, content: str) -> None:
        self.history.append(JarvisMessage(role=role, content=content))
        # Cap history to the last N turns to keep the context bounded.
        if len(self.history) > JARVIS_MAX_HISTORY_TURNS * 2:
            self.history = self.history[-JARVIS_MAX_HISTORY_TURNS * 2:]
        self.touch()

    def to_state(self) -> JarvisConversationState:
        return JarvisConversationState(
            conversation_id=self.conversation_id,
            history=list(self.history),
            model=self.model,
            context_size=self.context_size,
            provider=Provider.OLLAMA,
        )


class JarvisService:
    """Manages Jarvis conversations and the single local inference lock."""

    def __init__(self) -> None:
        self._conversations: dict[str, _Conversation] = {}
        self._global_lock = asyncio.Lock()
        self._idle_timeout = JARVIS_IDLE_TIMEOUT_SECONDS

    # ------------------------------------------------------------------
    # Conversation lifecycle
    # ------------------------------------------------------------------
    def get_or_create(self, conversation_id: Optional[str] = None,
                      model: Optional[str] = None,
                      context_size: Optional[int] = None) -> _Conversation:
        if conversation_id and conversation_id in self._conversations:
            return self._conversations[conversation_id]
        cid = conversation_id or uuid.uuid4().hex[:12]
        conv = _Conversation(
            conversation_id=cid,
            model=model or JARVIS_MODEL,
            context_size=context_size or JARVIS_CONTEXT_SIZE,
        )
        self._conversations[cid] = conv
        return conv

    def state(self, conversation_id: str) -> JarvisConversationState:
        conv = self._conversations.get(conversation_id)
        if conv is None:
            raise KeyError(conversation_id)
        return conv.to_state()

    def clear(self, conversation_id: str) -> None:
        conv = self._conversations.get(conversation_id)
        if conv is None:
            raise KeyError(conversation_id)
        conv.history.clear()
        conv.touch()

    def delete(self, conversation_id: str) -> None:
        self._conversations.pop(conversation_id, None)

    # ------------------------------------------------------------------
    # Chat
    # ------------------------------------------------------------------
    async def chat(self, request) -> tuple[str, JarvisConversationState, str]:
        """Stream a reply.  Returns (assistant_text, state, thinking).

        Raises OllamaError on connection failure -- the caller turns that
        into an HTTP error.  No cloud fallback exists.
        """
        conv = self.get_or_create(
            request.conversation_id if hasattr(request, "conversation_id") else None,
            model=request.model,
            context_size=request.context_size,
        )
        # Serialise all chat so only one inference runs at a time.
        async with self._global_lock:
            async with conv.lock:
                # Tell Ollama to keep the model loaded for the idle window.
                keep_alive = f"{max(self._idle_timeout, 1)}s"
                messages = [
                    {"role": m.role, "content": m.content} for m in conv.history
                ]
                messages.append({"role": "user", "content": request.message})

                conv.add("user", request.message)

                options = {"keep_alive": keep_alive}
                if request.context_size:
                    options["num_ctx"] = request.context_size

                parts: list[str] = []
                thoughts: list[str] = []
                try:
                    async for token in ollama_client_module.ollama_client.chat_stream(
                        model=conv.model,
                        messages=messages,
                        context_size=conv.context_size,
                        options=options,
                    ):
                        if token.content:
                            parts.append(token.content)
                        if token.thinking:
                            thoughts.append(token.thinking)
                except OllamaError:
                    # Roll back the user turn so a retry starts clean.
                    if conv.history and conv.history[-1].role == "user":
                        conv.history.pop()
                    raise

                text = "".join(parts).strip()
                thinking = "".join(thoughts).strip()
                conv.add("assistant", text)
                return text, conv.to_state(), thinking

    async def model_status(self) -> dict:
        """Return whether Ollama is reachable and which models are loaded."""
        try:
            models = await ollama_client_module.ollama_client.list_models()
            return {
                "available": True,
                "models": models,
                "default_model": JARVIS_MODEL,
            }
        except OllamaError as exc:
            return {
                "available": False,
                "models": [],
                "default_model": JARVIS_MODEL,
                "error": str(exc),
            }

    async def shutdown(self) -> None:
        await ollama_client_module.ollama_client.aclose()


jarvis = JarvisService()
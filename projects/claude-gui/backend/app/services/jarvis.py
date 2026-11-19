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
- Free-VRAM check: before loading a model, verify the GPU has enough free
  memory (configurable via ``JARVIS_VRAM_THRESOLD_MB``).  When free VRAM is
  below the threshold, the default model is swapped to the small_model
  (configured via ``JARVIS_SMALL_MODEL``; defaults to ``qwen2.5:1.5b``).
- Restart procedure (documented in README): to unload the model manually,
  call ``POST /api/v1/jarvis/clear/{id}``; to force-unload completely,
  call ``GET /api/v1/jarvis/restart`` which clears every conversation.
  To change the model after an idle timeout, update settings and send a
  new message -- the old model will stay until its idle window expires.
"""
from __future__ import annotations

import asyncio
import logging
import re
import subprocess
import time
import uuid
from dataclasses import dataclass, field
from typing import Optional

from app.config import (
    JARVIS_CONTEXT_SIZE,
    JARVIS_IDLE_TIMEOUT_SECONDS,
    JARVIS_MAX_HISTORY_TURNS,
    JARVIS_MODEL,
    JARVIS_SMALL_MODEL,
    JARVIS_VRAM_THRESHOLD_MB,
)
from app.models.schemas import (
    JarvisConversationState,
    JarvisMessage,
    Provider,
)
from app.services import ollama_client as ollama_client_module
from app.services.ollama_client import OllamaError
from app.usage.recording import record_jarvis

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# VRAM helpers
# ---------------------------------------------------------------------------

try:
    import pynvml  # type: ignore
except Exception:
    pynvml = None


def _parse_nvidia_smi_kv(text: str) -> dict[str, int]:
    """Parse ``nvidia-smi --query-gpu=a,b --format=csv,noheader`` output."""
    row = text.strip().splitlines()[0] if text.strip() else ""
    values = [v.strip().replace("MiB", "").strip() for v in row.split(",")]
    keys = ["memory.total_mb", "memory.used_mb", "memory.free_mb"]
    return {k: int(v) for k, v in zip(keys, values) if v}


def get_vram_info() -> dict | None:
    """Return ``{total_mb, used_mb, free_mb, name}`` or ``None`` if unavailable."""
    if pynvml is not None:
        try:
            pynvml.nvmlInit()
            handle = pynvml.nvmlDeviceGetHandleByIndex(0)
            name = pynvml.nvmlDeviceGetName(handle)
            if isinstance(name, bytes):
                name = name.decode("utf-8", "ignore")
            mem = pynvml.nvmlDeviceGetMemoryInfo(handle)
            return {
                "name": name,
                "total_mb": mem.total // (1024 * 1024),
                "used_mb": mem.used // (1024 * 1024),
                "free_mb": mem.free // (1024 * 1024),
            }
        except Exception as exc:
            logger.debug("pynvml failed: %s", exc)

    try:
        result = subprocess.run(
            ["nvidia-smi", "--query-gpu=name,memory.total,memory.used,memory.free",
             "--format=csv,noheader"],
            capture_output=True, text=True, timeout=5, check=False,
        )
        if result.returncode != 0:
            return None
        rows = result.stdout.strip().splitlines()
        if not rows:
            return None
        parts = [p.strip() for p in rows[0].split(",")]
        if len(parts) < 4:
            return None
        kv = _parse_nvidia_smi_kv(rows[0])
        return {"name": parts[0], "total_mb": kv["memory.total_mb"],
                "used_mb": kv["memory.used_mb"], "free_mb": kv["memory.free_mb"]}
    except Exception as exc:
        logger.debug("nvidia-smi failed: %s", exc)
    return None


def _model_size_estimate_mb(model: str) -> int:
    """Rough size estimate from well-known Ollama model names. Returns -1 when unknown.

    Keys include both the bare model family name (e.g. ``"qwen3"``) and tagged
    variants (e.g. ``"qwen2.5:1.5b"``) for precision.
    """
    guesses: dict[str, int] = {
        # family-level keys (covers all variants of a model family)
        "qwen2.5": 2100,           # baseline; per-tag overrides below
        "qwen2.5:0.5b": 400,
        "qwen2.5:1.5b": 1100,
        "qwen2.5:3b": 2100,
        "qwen2.5:7b": 4600,
        "qwen2.5:14b": 9000,
        "qwen2.5:32b": 20000,
        "qwen3": 5500,             # baseline
        "qwen3:8b": 5500,
        "qwen3:14b": 9000,
        "phi3.5": 2300,
        "phi3.5-mini": 2300,
        "phi3.5:3.8b": 2300,
        "gemma3": 3000,            # baseline
        "gemma3:1b": 800,
        "gemma3:4b": 3000,
        "gemma3:12b": 8000,
        "llama3.2": 2000,          # baseline
        "llama3.2:1b": 800,
        "llama3.2:3b": 2000,
        "llama3.1": 4800,          # baseline
        "llama3.1:8b": 4800,
        "llama3.1:70b": 40000,
        "llama3.1:405b": 230000,
        "mistral-nemo": 6000,
        "mistral-large": 24000,
        "deepseek-coder-v2-lite": 8000,
        "deepseek-coder-v2": 24000,
        "qwq": 14000,
    }
    tag_key = model.lower()
    family_key = tag_key.split(":")[0] if ":" in model else tag_key
    return guesses.get(tag_key, guesses.get(family_key, -1))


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
                final = None  # the done chunk carries Ollama's token counts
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
                        if token.done:
                            final = token
                except OllamaError:
                    # Roll back the user turn so a retry starts clean.
                    if conv.history and conv.history[-1].role == "user":
                        conv.history.pop()
                    raise

                text = "".join(parts).strip()
                thinking = "".join(thoughts).strip()
                conv.add("assistant", text)
                if final is not None:
                    record_jarvis(conv.model, final.prompt_eval_count, final.eval_count,
                                  final.eval_duration_ns)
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

    # ------------------------------------------------------------------
    # Free-VRAM aware model selection
    # ------------------------------------------------------------------
    async def _pick_model(self, preferred_model: str) -> str:
        """Return ``preferred_model`` or fall back to JARVIS_SMALL_MODEL when
        free GPU memory is below the threshold (when it can be detected)."""
        try:
            vram = get_vram_info()
        except Exception as exc:
            logger.debug("VRAM check failed, ignoring: %s", exc)
            return preferred_model
        if vram is None:
            return preferred_model
        estimate = _model_size_estimate_mb(preferred_model)
        if estimate < 0:
            # Unknown model -- trust the user's choice.
            return preferred_model
        if vram["free_mb"] >= JARVIS_VRAM_THRESHOLD_MB and estimate <= vram["free_mb"]:
            return preferred_model
        logger.info(
            "Switching from %s to %s: free=%.0fMiB < threshold=%dMiB or model needs %.0fMiB",
            preferred_model, JARVIS_SMALL_MODEL, vram["free_mb"],
            JARVIS_VRAM_THRESHOLD_MB, estimate,
        )
        return JARVIS_SMALL_MODEL

    async def restart(self) -> dict:
        """Force-unload every conversation so Ollama releases the model."""
        ids = list(self._conversations.keys())
        for cid in ids:
            self.delete(cid)
        return {"ok": True, "cleared_conversations": len(ids)}

    async def status_with_vram(self) -> dict:
        """Full status including current default model and VRAM info."""
        try:
            models = await ollama_client_module.ollama_client.list_models()
            available = True
            error = ""
        except OllamaError as exc:
            models = []
            available = False
            error = str(exc)

        preferred = await self._pick_model(JARVIS_MODEL)
        vram = None
        try:
            vram = get_vram_info()
        except Exception as exc:
            logger.debug("VRAM check failed: %s", exc)

        return {
            "available": available,
            "models": models,
            "default_model": JARVIS_MODEL,
            "active_model": preferred,
            "error": error,
            "vram": vram,
        }


jarvis = JarvisService()
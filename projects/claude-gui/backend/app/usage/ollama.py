"""Local Ollama VRAM helpers: list loaded models, unload them, free VRAM for Resolve.

Ollama is the only Jarvis transport (see services/ollama_client.py). These
helpers call its HTTP API on the configured base URL and nothing else.

Unload means ``POST /api/generate`` with ``keep_alive: 0`` and no prompt, which
Ollama treats as "unload this model now".

Resolve watcher: when ``jarvis.free_vram_for_resolve`` is on, a background loop
checks for ``Resolve.exe`` every ``WATCH_INTERVAL_S`` seconds. It unloads the
loaded models once per Resolve session and rearms when Resolve exits.
"""
from __future__ import annotations

import asyncio
import logging
from typing import Any, Callable, Iterable, Optional

import httpx

from app import settings_store
from app.config import OLLAMA_BASE_URL
from app.services import metrics

logger = logging.getLogger(__name__)

WATCH_INTERVAL_S = 30
HTTP_TIMEOUT_S = 5.0
RESOLVE_PROCESS = "resolve.exe"


class OllamaUnavailable(RuntimeError):
    """Ollama could not be reached or returned an error."""


def _client(base_url: str, client: Optional[httpx.Client]) -> httpx.Client:
    return client if client is not None else httpx.Client(base_url=base_url, timeout=HTTP_TIMEOUT_S)


def loaded_models(base_url: str = OLLAMA_BASE_URL, client: Optional[httpx.Client] = None) -> list[dict[str, Any]]:
    """Models currently in memory (``GET /api/ps``). Raises OllamaUnavailable."""
    c = _client(base_url, client)
    try:
        resp = c.get("/api/ps")
    except httpx.HTTPError as exc:
        raise OllamaUnavailable(f"Ollama unreachable: {exc}") from exc
    finally:
        if client is None:
            c.close()
    if resp.status_code != 200:
        raise OllamaUnavailable(f"Ollama /api/ps returned HTTP {resp.status_code}")
    models = resp.json().get("models", [])
    out = []
    for m in models if isinstance(models, list) else []:
        if not isinstance(m, dict) or not isinstance(m.get("name"), str):
            continue
        size = m.get("size_vram", m.get("size", 0))
        out.append({
            "name": m["name"],
            "size_vram_mb": int(size / (1024 * 1024)) if isinstance(size, (int, float)) else None,
            "expires_at": m.get("expires_at") if isinstance(m.get("expires_at"), str) else None,
        })
    return out


def unload(model: str, base_url: str = OLLAMA_BASE_URL, client: Optional[httpx.Client] = None) -> bool:
    """Ask Ollama to drop ``model`` from memory now. True when Ollama accepted it."""
    if not model or len(model) > 80:
        raise ValueError("model name is required (max 80 characters)")
    c = _client(base_url, client)
    try:
        resp = c.post("/api/generate", json={"model": model, "keep_alive": 0})
    except httpx.HTTPError as exc:
        raise OllamaUnavailable(f"Ollama unreachable: {exc}") from exc
    finally:
        if client is None:
            c.close()
    return resp.status_code == 200


def resolve_running(process_names: Optional[Callable[[], Iterable[str]]] = None) -> bool:
    """True if Resolve.exe is running. Fail-soft: no psutil means False."""
    try:
        names = process_names() if process_names else _process_names()
    except Exception as exc:  # pragma: no cover - depends on env
        logger.debug("process scan failed: %s", exc)
        return False
    return any(str(n).lower() == RESOLVE_PROCESS for n in names)


def _process_names() -> Iterable[str]:
    psutil = metrics._load_psutil()
    if psutil is None:
        return []
    return [p.info.get("name") or "" for p in psutil.process_iter(["name"])]


class ResolveWatcher:
    """Unloads loaded models once per Resolve session. Call ``tick()`` on a schedule."""

    def __init__(self, base_url: str = OLLAMA_BASE_URL,
                 process_names: Optional[Callable[[], Iterable[str]]] = None,
                 enabled: Optional[Callable[[], bool]] = None) -> None:
        self.base_url = base_url
        self._process_names = process_names
        self._enabled = enabled or (lambda: settings_store.load_settings().jarvis.free_vram_for_resolve)
        self._unloaded_this_session = False
        self.last_unloaded: list[str] = []

    def tick(self) -> list[str]:
        """One check. Returns the model names unloaded in this tick (usually empty)."""
        if not self._enabled():
            return []
        if not resolve_running(self._process_names):
            self._unloaded_this_session = False  # rearm for the next Resolve session
            return []
        if self._unloaded_this_session:
            return []
        self._unloaded_this_session = True  # set first: never retry in a loop if Ollama is down
        done: list[str] = []
        try:
            for m in loaded_models(self.base_url):
                if unload(m["name"], self.base_url):
                    done.append(m["name"])
        except (OllamaUnavailable, ValueError) as exc:
            logger.info("Resolve watcher could not unload models: %s", exc)
        self.last_unloaded = done
        return done

    async def run_forever(self, interval: float = WATCH_INTERVAL_S) -> None:
        while True:
            try:
                await asyncio.to_thread(self.tick)
            except Exception as exc:  # pragma: no cover - keep the loop alive
                logger.warning("Resolve watcher error: %s", exc)
            await asyncio.sleep(interval)

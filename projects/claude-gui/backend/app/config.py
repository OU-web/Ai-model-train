"""Centralised configuration for the claude-gui backend.

All values are read from environment variables with safe defaults.  Nothing
here touches the network, so importing this module is side-effect free and can
be done safely from tests.
"""
from __future__ import annotations

import os
from pathlib import Path
from typing import Optional


def _env_str(name: str, default: str) -> str:
    return os.environ.get(name, default) or default


def _env_int(name: str, default: int) -> int:
    raw = os.environ.get(name)
    if raw is None or raw == "":
        return default
    try:
        return int(raw)
    except ValueError:
        return default


def _env_bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


# --- Ollama ----------------------------------------------------------------
OLLAMA_BASE_URL: str = _env_str("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
OLLAMA_DEFAULT_MODEL: str = _env_str("OLLAMA_DEFAULT_MODEL", "qwen3:8b")
OLLAMA_DEFAULT_CONTEXT: int = _env_int("OLLAMA_DEFAULT_CONTEXT", 4096)
OLLAMA_IDLE_TIMEOUT_SECONDS: int = _env_int("OLLAMA_IDLE_TIMEOUT_SECONDS", 240)

# --- Backend ---------------------------------------------------------------
BACKEND_HOST: str = _env_str("BACKEND_HOST", "127.0.0.1")
BACKEND_PORT: int = _env_int("BACKEND_PORT", 8000)

# --- Jarvis ----------------------------------------------------------------
JARVIS_ENABLED: bool = _env_bool("JARVIS_ENABLED", True)
JARVIS_MODEL: str = _env_str("JARVIS_MODEL", OLLAMA_DEFAULT_MODEL)
JARVIS_SMALL_MODEL: str = _env_str("JARVIS_SMALL_MODEL", "qwen2.5:1.5b")
JARVIS_CONTEXT_SIZE: int = _env_int("JARVIS_CONTEXT_SIZE", OLLAMA_DEFAULT_CONTEXT)
JARVIS_IDLE_TIMEOUT_SECONDS: int = _env_int(
    "JARVIS_IDLE_TIMEOUT_SECONDS", OLLAMA_IDLE_TIMEOUT_SECONDS
)
JARVIS_MAX_HISTORY_TURNS: int = _env_int("JARVIS_MAX_HISTORY_TURNS", 20)
JARVIS_MAX_TOKENS: int = _env_int("JARVIS_MAX_TOKENS", 2048)
# When free VRAM drops below this threshold (MB), switch to JARVIS_SMALL_MODEL.
JARVIS_VRAM_THRESHOLD_MB: int = _env_int("JARVIS_VRAM_THRESHOLD_MB", 4000)

# --- Cloud handoff (explicit opt-in only) ----------------------------------
CLOUD_HANDOFF_ENABLED: bool = _env_bool("CLOUD_HANDOFF_ENABLED", False)

# --- Voice (placeholders only - no speech models loaded in J0) -------------
VOICE_ENABLED: bool = _env_bool("VOICE_ENABLED", False)
VOICE_INPUT_DEVICE: Optional[str] = os.environ.get("VOICE_INPUT_DEVICE") or None
VOICE_OUTPUT_DEVICE: Optional[str] = os.environ.get("VOICE_OUTPUT_DEVICE") or None

# --- Paths -----------------------------------------------------------------
PROJECT_ROOT: Path = Path(__file__).resolve().parents[2]
DATA_DIR: Path = Path(_env_str("DATA_DIR", str(PROJECT_ROOT / "data")))
DATA_DIR.mkdir(parents=True, exist_ok=True)

# The Claude Agent SDK (G0) is intentionally left to its own defaults.  We do
# not import it at module import time so the backend boots even when the
# optional CLI is absent.
CLAUDE_AGENT_SDK_ENABLED: bool = _env_bool("CLAUDE_AGENT_SDK_ENABLED", True)
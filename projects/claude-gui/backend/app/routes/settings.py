"""Settings routes."""
from __future__ import annotations

import logging
import os

from fastapi import APIRouter

from app.config import (
    BACKEND_HOST,
    BACKEND_PORT,
    CLOUD_HANDOFF_ENABLED,
    JARVIS_CONTEXT_SIZE,
    JARVIS_IDLE_TIMEOUT_SECONDS,
    JARVIS_MODEL,
    OLLAMA_BASE_URL,
    OLLAMA_DEFAULT_CONTEXT,
    OLLAMA_DEFAULT_MODEL,
    OLLAMA_IDLE_TIMEOUT_SECONDS,
    VOICE_ENABLED,
)
from app.models.schemas import SettingsResponse, SettingsUpdateRequest

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/settings", tags=["settings"])


def _env_set(name: str, value) -> None:
    """Helper to set an environment variable for the current process."""
    if value is not None:
        os.environ[name] = str(value)


@router.get("", response_model=SettingsResponse)
async def get_settings():
    return SettingsResponse(
        ollama_url=OLLAMA_BASE_URL,
        local_model=OLLAMA_DEFAULT_MODEL,
        context_size=OLLAMA_DEFAULT_CONTEXT,
        idle_timeout_seconds=OLLAMA_IDLE_TIMEOUT_SECONDS,
        voice_enabled=VOICE_ENABLED,
        cloud_handoff_enabled=CLOUD_HANDOFF_ENABLED,
        jarvis_model=JARVIS_MODEL,
        jarvis_context_size=JARVIS_CONTEXT_SIZE,
        jarvis_idle_timeout_seconds=JARVIS_IDLE_TIMEOUT_SECONDS,
    )


@router.post("", response_model=SettingsResponse)
async def update_settings(request: SettingsUpdateRequest):
    if request.ollama_url:
        _env_set("OLLAMA_BASE_URL", request.ollama_url)
    if request.local_model:
        _env_set("OLLAMA_DEFAULT_MODEL", request.local_model)
    if request.context_size:
        _env_set("OLLAMA_DEFAULT_CONTEXT", request.context_size)
    if request.idle_timeout_seconds:
        _env_set("OLLAMA_IDLE_TIMEOUT_SECONDS", request.idle_timeout_seconds)
    if request.voice_enabled is not None:
        _env_set("VOICE_ENABLED", request.voice_enabled)
    if request.cloud_handoff_enabled is not None:
        _env_set("CLOUD_HANDOFF_ENABLED", request.cloud_handoff_enabled)
    if request.jarvis_model:
        _env_set("JARVIS_MODEL", request.jarvis_model)
    if request.jarvis_context_size:
        _env_set("JARVIS_CONTEXT_SIZE", request.jarvis_context_size)
    if request.jarvis_idle_timeout_seconds:
        _env_set("JARVIS_IDLE_TIMEOUT_SECONDS", request.jarvis_idle_timeout_seconds)

    # Re-import config to pick up the new env vars
    import importlib
    import app.config as cfg
    importlib.reload(cfg)

    return SettingsResponse(
        ollama_url=cfg.OLLAMA_BASE_URL,
        local_model=cfg.OLLAMA_DEFAULT_MODEL,
        context_size=cfg.OLLAMA_DEFAULT_CONTEXT,
        idle_timeout_seconds=cfg.OLLAMA_IDLE_TIMEOUT_SECONDS,
        voice_enabled=cfg.VOICE_ENABLED,
        cloud_handoff_enabled=cfg.CLOUD_HANDOFF_ENABLED,
        jarvis_model=cfg.JARVIS_MODEL,
        jarvis_context_size=cfg.JARVIS_CONTEXT_SIZE,
        jarvis_idle_timeout_seconds=cfg.JARVIS_IDLE_TIMEOUT_SECONDS,
    )

"""Health + system-status routes."""
from __future__ import annotations

import logging

from fastapi import APIRouter

from app.models.schemas import SystemMetrics
from app.services import metrics as metrics_service
from app.security import API_TOKEN

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["health"])


@router.get("/health")
async def health():
    """Liveness probe.  Public on purpose: the browser fetches this first to
    learn the startup token before it can call any other API route."""
    return {
        "status": "ok",
        "service": "claude-gui-backend",
        "jarvis": "available",
        "api_token": API_TOKEN,
    }


@router.get("/system", response_model=SystemMetrics)
async def system_metrics():
    return metrics_service.collect()


@router.get("/status")
async def status():
    """Combined status used by the dashboard."""
    from app.services.coding_agent import coding_agent
    from app.services.jarvis import jarvis

    ollama = await jarvis.model_status()
    return {
        "backend": "ok",
        "coding_agent": coding_agent.status().model_dump(),
        "jarvis": {
            "available": ollama["available"],
            "model": ollama.get("default_model"),
            "error": ollama.get("error"),
        },
        "system": metrics_service.collect().model_dump(),
    }
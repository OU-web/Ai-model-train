"""Ollama connectivity routes."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException

from app.config import OLLAMA_BASE_URL, OLLAMA_DEFAULT_CONTEXT, OLLAMA_DEFAULT_MODEL
from app.models.schemas import (
    OllamaModelInfo,
    OllamaStatusResponse,
)
import app.services.ollama_client as ollama_client_module
from app.services.ollama_client import OllamaError

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/ollama", tags=["ollama"])


@router.get("/status", response_model=OllamaStatusResponse)
async def ollama_status():
    try:
        models_raw = await ollama_client_module.ollama_client.list_models()
    except OllamaError as exc:
        return OllamaStatusResponse(
            available=False, base_url=OLLAMA_BASE_URL, error=str(exc)
        )
    models = [
        OllamaModelInfo(
            name=m.get("name", ""),
            size=m.get("size"),
            context_length=(m.get("details") or {}).get("context_length"),
            details=m.get("details"),
        )
        for m in models_raw
    ]
    return OllamaStatusResponse(
        available=True, base_url=OLLAMA_BASE_URL, models=models
    )


@router.get("/models")
async def list_models():
    try:
        models_raw = await ollama_client_module.ollama_client.list_models()
    except OllamaError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    return {
        "models": [
            {
                "name": m.get("name", ""),
                "size": m.get("size"),
                "context_length": (m.get("details") or {}).get("context_length"),
            }
            for m in models_raw
        ],
        "default_model": OLLAMA_DEFAULT_MODEL,
        "default_context": OLLAMA_DEFAULT_CONTEXT,
    }
"""Jarvis (J0) routes.

Streaming is delivered as newline-delimited JSON over a plain HTTP endpoint
so the browser can consume it with ``fetch`` + ReadableStream.  There is no
cloud path here -- if Ollama fails the client gets an HTTP 503 and nothing
else is tried.
"""
from __future__ import annotations

import asyncio
import json
import logging

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from app.models.schemas import (
    JarvisChatRequest,
    JarvisClearResponse,
    JarvisConversationState,
    JarvisModelListResponse,
)
from app.services.ollama_client import OllamaError
from app.services.jarvis import jarvis

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/jarvis", tags=["jarvis"])


@router.post("/chat")
async def jarvis_chat(request: JarvisChatRequest):
    """Stream a local reply.  Local-only; no cloud fallback."""
    try:
        text, state, thinking = await jarvis.chat(request)
    except OllamaError as exc:
        raise HTTPException(status_code=503, detail=f"Local model unavailable: {exc}")

    async def event_stream():
        # Send reasoning first, then the reply, then the final state.
        if thinking:
            yield json.dumps({"type": "thinking", "content": thinking}) + "\n"
        yield json.dumps({"type": "delta", "content": text}) + "\n"
        yield json.dumps({"type": "state", "state": state.model_dump()}) + "\n"

    return StreamingResponse(event_stream(), media_type="application/x-ndjson")


@router.get("/state/{conversation_id}", response_model=JarvisConversationState)
async def get_state(conversation_id: str):
    try:
        return jarvis.state(conversation_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="conversation not found")


@router.post("/clear/{conversation_id}", response_model=JarvisClearResponse)
async def clear_conversation(conversation_id: str):
    try:
        jarvis.clear(conversation_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="conversation not found")
    return JarvisClearResponse(conversation_id=conversation_id)


@router.delete("/{conversation_id}")
async def delete_conversation(conversation_id: str):
    jarvis.delete(conversation_id)
    return {"ok": True}


@router.get("/models", response_model=JarvisModelListResponse)
async def jarvis_models():
    status = await jarvis.model_status()
    return JarvisModelListResponse(
        models=status["models"], default_model=status["default_model"]
    )


@router.post("/restart")
async def jarvis_restart():
    """Clear every conversation so Ollama will unload the current model."""
    status = await jarvis.restart()
    return status


@router.get("/status")
async def jarvis_status():
    """Detailed status including selected model (with VRAM fallback) and VRAM info."""
    return await jarvis.status_with_vram()
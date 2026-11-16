"""Pydantic schemas shared across the API.

These are deliberately small and serialisable.  Nothing here depends on a
running model, so the API surface can be unit-tested without Ollama.
"""
from __future__ import annotations

from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


class Provider(str, Enum):
    """Where a chat response came from.  Local-only for J0."""

    OLLAMA = "ollama"
    CLOUD = "cloud"  # explicit opt-in only, never automatic


class TaskStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class OllamaModelInfo(BaseModel):
    name: str
    size: Optional[int] = None
    context_length: Optional[int] = None
    details: Optional[dict[str, Any]] = None


class OllamaStatusResponse(BaseModel):
    available: bool
    base_url: str
    models: list[OllamaModelInfo] = Field(default_factory=list)
    error: Optional[str] = None


class SystemMetrics(BaseModel):
    """Lightweight host metrics.  GPU fields are None when unavailable."""

    cpu_percent: Optional[float] = None
    memory_total_mb: Optional[int] = None
    memory_used_mb: Optional[int] = None
    memory_percent: Optional[float] = None
    gpu_name: Optional[str] = None
    gpu_utilization_percent: Optional[float] = None
    gpu_memory_total_mb: Optional[int] = None
    gpu_memory_used_mb: Optional[int] = None
    gpu_memory_percent: Optional[float] = None
    ollama_vram_mb: Optional[int] = None


class AgentStatusResponse(BaseModel):
    provider: str
    model: Optional[str] = None
    available: bool
    error: Optional[str] = None
    active_tasks: int = 0


class CodingAgentTaskRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=8192)
    project: Optional[str] = None
    max_turns: int = Field(default=1, ge=1, le=20)


class CodingAgentTaskResponse(BaseModel):
    task_id: str
    status: TaskStatus
    output: str = ""
    error: Optional[str] = None


class JarvisChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4096)
    model: Optional[str] = None
    context_size: Optional[int] = None
    stream: bool = True


class JarvisUploadResponse(BaseModel):
    file_id: str
    filename: str
    content_type: str
    size: int


class JarvisMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class JarvisConversationState(BaseModel):
    conversation_id: str
    history: list[JarvisMessage] = Field(default_factory=list)
    model: str
    context_size: int
    provider: Provider = Provider.OLLAMA


class JarvisClearResponse(BaseModel):
    ok: bool = True
    conversation_id: str


class JarvisModelListResponse(BaseModel):
    models: list[OllamaModelInfo]
    default_model: str


class SettingsResponse(BaseModel):
    ollama_url: str
    local_model: str
    context_size: int
    idle_timeout_seconds: int
    voice_enabled: bool
    cloud_handoff_enabled: bool
    jarvis_model: str
    jarvis_context_size: int
    jarvis_idle_timeout_seconds: int


class SettingsUpdateRequest(BaseModel):
    ollama_url: Optional[str] = None
    local_model: Optional[str] = None
    context_size: Optional[int] = Field(default=None, ge=256, le=131072)
    idle_timeout_seconds: Optional[int] = Field(default=None, ge=0)
    voice_enabled: Optional[bool] = None
    cloud_handoff_enabled: Optional[bool] = None
    jarvis_model: Optional[str] = None
    jarvis_context_size: Optional[int] = Field(default=None, ge=256, le=131072)
    jarvis_idle_timeout_seconds: Optional[int] = Field(default=None, ge=0)


class ErrorResponse(BaseModel):
    error: str
    detail: Optional[str] = None
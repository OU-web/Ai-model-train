"""Coding agent (G0) routes."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    CodingAgentTaskRequest,
    CodingAgentTaskResponse,
)
from app.services.coding_agent import coding_agent

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/coding-agent", tags=["coding-agent"])


@router.get("/status")
async def agent_status():
    return coding_agent.status()


@router.post("/task", response_model=CodingAgentTaskResponse)
async def submit_task(request: CodingAgentTaskRequest):
    task_id = await coding_agent.submit_task(
        prompt=request.prompt,
        project=request.project,
        max_turns=request.max_turns,
    )
    return CodingAgentTaskResponse(task_id=task_id, status="pending")


@router.get("/task/{task_id}", response_model=CodingAgentTaskResponse)
async def get_task(task_id: str):
    return await coding_agent.get_task(task_id)

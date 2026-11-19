"""Coding agent routes: submit a task, stream its events (SSE), approve Bash commands."""
from __future__ import annotations

import json
import logging
from typing import Literal

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.agent.autonomy import AutonomyMode, parse_autonomy
from app.agent.runner import DailyLimitError, agent_runner
from app.agent.uploads import save_upload

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/coding-agent", tags=["coding-agent"])


class TaskRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=20000)
    project: str = Field(min_length=1, max_length=64)
    max_turns: int = Field(default=20, ge=1, le=100)
    autonomy: str = Field(default="ask")
    confirm_unrestricted: bool = Field(default=False)
    attachments: list[str] = Field(default_factory=list)


class ApprovalRequest(BaseModel):
    task_id: str
    tool_use_id: str
    decision: Literal["allow", "deny"]


@router.post("/task")
async def submit_task(req: TaskRequest) -> dict:
    try:
        autonomy = parse_autonomy(req.autonomy)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    if autonomy == AutonomyMode.UNRESTRICTED and not req.confirm_unrestricted:
        raise HTTPException(
            status_code=400,
            detail="unrestricted mode requires confirm_unrestricted=true",
        )
    try:
        task_id = await agent_runner.submit_task(
            req.prompt,
            req.project,
            req.max_turns,
            autonomy=autonomy,
            confirm_unrestricted=req.confirm_unrestricted,
            attachments=req.attachments,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except DailyLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc))
    return {"task_id": task_id, "status": "running", "output": "", "error": None}


@router.post("/upload")
async def upload(project: str, files: list[UploadFile] = File(...)) -> dict:
    """Save uploaded files into projects/<name>/inputs/.

    Returns the list of saved files with their sizes and extracted text paths.
    """
    saved = save_upload(project, files)
    return {"files": saved}


@router.get("/task/{task_id}")
async def get_task(task_id: str) -> dict:
    state = agent_runner.get_state(task_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Unknown task id")
    return state.snapshot()


@router.get("/stream/{task_id}")
async def stream_task(task_id: str) -> StreamingResponse:
    """Server-sent events. Uses fetch streaming in the browser, because EventSource cannot send the token header."""
    state = agent_runner.get_state(task_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Unknown task id")

    async def gen():
        async for event in state.iter_events():
            yield f"data: {json.dumps(event)}\n\n"

    return StreamingResponse(
        gen(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.post("/approve")
async def approve(req: ApprovalRequest) -> dict:
    ok = agent_runner.broker.resolve(req.task_id, req.tool_use_id, req.decision == "allow")
    if not ok:
        raise HTTPException(status_code=404, detail="No pending approval for that task and tool call")
    return {"status": req.decision, "task_id": req.task_id, "tool_use_id": req.tool_use_id}

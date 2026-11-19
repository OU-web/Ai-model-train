"""Coding agent routes: submit a task, stream its events (SSE), approve Bash commands."""
from __future__ import annotations

import json
import logging
from typing import Literal

import asyncio

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.agent import checkpoint, manifest
from app.agent.autonomy import AutonomyMode, parse_autonomy
from app.agent.paths import resolve_project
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


class UndoRequest(BaseModel):
    confirm: bool = Field(default=False)
    # Move (never delete) files the run created into data/trash/<task_id>/.
    remove_new_files: bool = Field(default=False)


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
def upload(
    project: str,
    files: list[UploadFile] = File(...),
    autonomy: str | None = None,
    confirm_unrestricted: bool = False,
) -> dict:
    """Save uploaded files into projects/<name>/inputs/.

    Sync on purpose: FastAPI runs it in the threadpool, so large writes do not
    block the event loop. Executables are accepted only in unrestricted mode,
    which also needs confirm_unrestricted=true.
    Returns the list of saved files with their sizes and extracted text paths.
    """
    try:
        mode = parse_autonomy(autonomy)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    allow_exec = mode == AutonomyMode.UNRESTRICTED
    if allow_exec and not confirm_unrestricted:
        raise HTTPException(
            status_code=400,
            detail="unrestricted mode requires confirm_unrestricted=true",
        )
    try:
        saved = save_upload(project, files, allow_executables=allow_exec)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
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


@router.get("/undo/{task_id}/preview")
async def undo_preview(task_id: str) -> dict:
    """What undo would do: files restored from the checkpoint, and run-created files that would move."""
    state = agent_runner.get_state(task_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Unknown task id")
    if not state.done:
        raise HTTPException(status_code=409, detail="task is still running; undo after it finishes")
    try:
        project_dir = resolve_project(state.project)
        return await asyncio.to_thread(manifest.preview, project_dir, task_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except manifest.ManifestError as exc:
        raise HTTPException(status_code=409, detail=str(exc))


@router.post("/undo/{task_id}")
async def undo_task(task_id: str, req: UndoRequest) -> dict:
    """Restore the project's tracked files to the checkpoint saved before this task.

    Requires ``confirm: true`` because it overwrites project files. Only the task's
    own project is touched. Files the run created stay unless ``remove_new_files``
    is true, in which case they are moved to ``data/trash/<task_id>/`` (never deleted).
    Token and Origin checks are applied by the API middleware.
    """
    state = agent_runner.get_state(task_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Unknown task id")
    if not req.confirm:
        raise HTTPException(status_code=400, detail="undo rewrites project files; send confirm=true")
    if not state.done:
        raise HTTPException(status_code=409, detail="task is still running; undo after it finishes")
    if not state.checkpoint:
        raise HTTPException(status_code=409, detail="this task has no checkpoint to restore")
    try:
        project_dir = resolve_project(state.project)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    # Read-only plan first, so a refusal happens before anything on disk changes.
    new_files: list[str] = []
    if req.remove_new_files:
        try:
            plan = await asyncio.to_thread(manifest.preview, project_dir, task_id)
        except manifest.ManifestError as exc:
            raise HTTPException(status_code=409, detail=str(exc))
        if not plan["can_move_new_files"]:
            raise HTTPException(
                status_code=409,
                detail="cannot move new files: manifest incomplete or more than "
                       f"{manifest.MAX_TRASH_FILES} new files; restore only",
            )
        new_files = plan["new_files"]

    # Restore first. If the restore fails, nothing else has been touched.
    cp = checkpoint.Checkpoint(sha=state.checkpoint, message="", branch="")
    ok = await asyncio.to_thread(checkpoint.undo, project_dir, cp)
    if not ok:
        raise HTTPException(status_code=500, detail="undo failed; no files were moved")

    # Trash new files only after the restore succeeded. Failure here is reported, not hidden.
    moved = 0
    if req.remove_new_files and new_files:
        try:
            result = await asyncio.to_thread(
                manifest.trash_new_files, project_dir, task_id, new_files)
            moved = result["moved"]
        except manifest.ManifestError as exc:
            raise HTTPException(
                status_code=500,
                detail=f"files restored, but moving new files to trash failed: {exc}",
            )
    return {"status": "restored", "task_id": task_id, "checkpoint": state.checkpoint,
            "new_files_moved": moved}

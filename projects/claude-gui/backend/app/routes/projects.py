"""Project listing routes."""
from __future__ import annotations

import json
import logging
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

from app.agent import project_files
from app.agent.paths import resolve_project
from app.config import PROJECT_ROOT

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["projects"])


def _list_projects() -> list[dict]:
    projects_dir = PROJECT_ROOT / "projects"
    out: list[dict] = []
    if not projects_dir.exists():
        return out
    for entry in sorted(projects_dir.iterdir()):
        if not entry.is_dir() or entry.name.startswith("."):
            continue
        meta_path = entry / "project.json"
        info = {"name": entry.name, "type": "unknown"}
        if meta_path.exists():
            try:
                info.update(json.loads(meta_path.read_text(encoding="utf-8")))
            except Exception as exc:  # pragma: no cover
                logger.debug("bad project.json for %s: %s", entry.name, exc)
        out.append(info)
    return out


@router.get("/projects")
async def list_projects():
    return {"projects": _list_projects()}


def _project_dir(name: str) -> Path:
    try:
        return resolve_project(name)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="project not found") from exc


@router.get("/projects/{name}/tree")
async def project_tree(name: str):
    return project_files.tree(_project_dir(name))


@router.get("/projects/{name}/changes")
async def project_changes(name: str):
    try:
        return project_files.changes(_project_dir(name))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail="could not read git history") from exc


@router.get("/projects/{name}/file")
async def project_file(name: str, path: str = Query(..., max_length=1024)):
    try:
        return project_files.preview(_project_dir(name), path)
    except project_files.FileViewError as exc:
        raise HTTPException(status_code=exc.status, detail=str(exc)) from exc
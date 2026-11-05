"""Project listing routes."""
from __future__ import annotations

import json
import logging
from pathlib import Path

from fastapi import APIRouter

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
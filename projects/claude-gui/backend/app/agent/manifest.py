"""File manifests for undo: what a project looked like before a run, and moving run-created files aside.

``checkpoint.create`` calls ``write_manifest`` after a checkpoint commit. The
manifest lists the project's files at that moment as relative POSIX paths, in
``data/checkpoints/<task_id>.json``.

Undo can then say which files a run created (present now, absent from the
manifest). Those files are only ever *moved* to ``data/trash/<task_id>/``.
Nothing is deleted, and nothing outside the project folder is touched.
"""
from __future__ import annotations

import json
import logging
import os
import re
import shutil
from pathlib import Path
from typing import Any, Optional

from app.config import DATA_DIR

logger = logging.getLogger(__name__)

CHECKPOINT_DIR: Path = DATA_DIR / "checkpoints"
TRASH_DIR: Path = DATA_DIR / "trash"

SKIP_DIRS = frozenset({".git", "node_modules", ".venv", "__pycache__"})
MAX_LISTED_FILES = 20000   # manifests above this are marked truncated
MAX_TRASH_FILES = 500      # undo refuses to move more than this in one go
_TASK_ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


class ManifestError(RuntimeError):
    """A manifest or trash action cannot be done; the message is safe to show."""


def _check_task_id(task_id: str) -> str:
    if not isinstance(task_id, str) or not _TASK_ID.match(task_id):
        raise ManifestError("invalid task id")
    return task_id


def _is_secret(rel: str) -> bool:
    name = rel.rsplit("/", 1)[-1].lower()
    return name == ".env" or name.startswith(".env.")


def walk_project(project_dir: Path) -> tuple[list[str], bool]:
    """Relative POSIX paths of regular files under ``project_dir``.

    Returns (paths, truncated). Skips SKIP_DIRS and symbolic links.
    """
    root = project_dir.resolve()
    out: list[str] = []
    for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        for fname in sorted(filenames):
            full = Path(dirpath) / fname
            if full.is_symlink() or not full.is_file():
                continue
            out.append(full.relative_to(root).as_posix())
            if len(out) >= MAX_LISTED_FILES:
                return out, True
    return out, False


def manifest_path(task_id: str) -> Path:
    return CHECKPOINT_DIR / f"{_check_task_id(task_id)}.json"


def write_manifest(project_dir: Path, task_id: str) -> Optional[Path]:
    """Save the current file list for this task. Never raises; returns None on failure."""
    try:
        files, truncated = walk_project(project_dir)
        CHECKPOINT_DIR.mkdir(parents=True, exist_ok=True)
        target = manifest_path(task_id)
        body = {
            "task_id": task_id,
            "project": project_dir.name,
            "files": files,
            "truncated": truncated,
        }
        tmp = target.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(body), encoding="utf-8")
        os.replace(tmp, target)
        return target
    except Exception as exc:
        logger.warning("manifest write failed for %s: %s", task_id, exc)
        return None


def load_manifest(task_id: str) -> Optional[dict[str, Any]]:
    try:
        data = json.loads(manifest_path(task_id).read_text(encoding="utf-8"))
    except (OSError, ValueError, ManifestError):
        return None
    if not isinstance(data, dict) or not isinstance(data.get("files"), list):
        return None
    return data


def preview(project_dir: Path, task_id: str) -> dict[str, Any]:
    """What undo would do: files restored from the checkpoint, and run-created files that would move.

    Raises ManifestError when there is no usable manifest.
    """
    manifest = load_manifest(task_id)
    if manifest is None:
        raise ManifestError("no file manifest for this task")
    recorded = set(manifest["files"])
    current, _ = walk_project(project_dir)
    new_files = [p for p in current if p not in recorded and not _is_secret(p)]
    truncated = bool(manifest.get("truncated"))
    return {
        "restore": sorted(recorded),
        "restore_count": len(recorded),
        "new_files": new_files,
        "new_file_count": len(new_files),
        "complete": not truncated,
        "can_move_new_files": not truncated and len(new_files) <= MAX_TRASH_FILES,
    }


def trash_new_files(project_dir: Path, task_id: str, new_files: list[str]) -> dict[str, Any]:
    """Move run-created files into ``data/trash/<task_id>/``. Never deletes.

    Refuses more than MAX_TRASH_FILES, any path that escapes the project, and
    secret files. Name clashes in the trash get a numeric suffix.
    """
    _check_task_id(task_id)
    if len(new_files) > MAX_TRASH_FILES:
        raise ManifestError(f"too many new files to move at once (max {MAX_TRASH_FILES})")
    root = project_dir.resolve()
    dest_root = TRASH_DIR / task_id
    moved: list[str] = []
    for rel in new_files:
        if _is_secret(rel) or rel.startswith("/") or ".." in rel.split("/"):
            raise ManifestError(f"refusing to move {rel!r}")
        src = (root / rel).resolve()
        if not src.is_relative_to(root) or src.is_symlink() or not src.is_file():
            raise ManifestError(f"refusing to move {rel!r}")
        target = dest_root / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        final = target
        counter = 1
        while final.exists():
            final = target.with_name(f"{target.stem}.{counter}{target.suffix}")
            counter += 1
        shutil.move(str(src), str(final))
        moved.append(rel)
    return {"moved": len(moved), "trash": str(dest_root)}

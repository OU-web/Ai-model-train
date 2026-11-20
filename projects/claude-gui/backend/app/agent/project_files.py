"""Read-only views of a project folder for the GUI: file tree, changes since the last checkpoint, file preview.

Nothing here writes to disk. Every path is resolved and checked to be inside
``projects/<name>/``. Secret files (``.env``, keys, credential files) and ``.git``
are never listed, diffed or previewed.
"""
from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from app.agent import checkpoint, manifest
from app.agent.paths import is_secret_path, project_path, workspace_root

MAX_TREE_ENTRIES = 2000
MAX_PREVIEW_BYTES = 256 * 1024  # previews show at most this much of a file
_SECRET_SUFFIXES = (".pem", ".key", ".p12", ".pfx")
_SECRET_PREFIXES = ("id_rsa", "id_ed25519", "id_ecdsa", "id_dsa")
_SECRET_NAMES = frozenset({"credentials.json", "secrets.json", ".netrc", ".npmrc", ".pypirc"})


class FileViewError(RuntimeError):
    """A view cannot be produced; the message is safe to show. ``status`` is the HTTP code to use."""

    def __init__(self, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.status = status


def is_blocked(rel: str) -> bool:
    """True for paths the GUI must never list, diff or preview."""
    parts = [p for p in rel.split("/") if p]
    if any(p.lower() == ".git" for p in parts):
        return True
    name = parts[-1].lower() if parts else ""
    if is_secret_path(name):
        return True
    if name.endswith(_SECRET_SUFFIXES) or name.startswith(_SECRET_PREFIXES):
        return True
    return name in _SECRET_NAMES


def tree(project_dir: Path) -> dict[str, Any]:
    """Folders and files under the project. Capped at MAX_TREE_ENTRIES; symlinks are skipped."""
    root = project_dir.resolve()
    entries: list[dict[str, Any]] = []
    truncated = False
    for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
        base = Path(dirpath)
        dirnames[:] = sorted(
            d for d in dirnames
            if d not in manifest.SKIP_DIRS and not (base / d).is_symlink()
        )
        for d in dirnames:
            rel = (base / d).relative_to(root).as_posix()
            if not is_blocked(rel):
                entries.append({"path": rel, "type": "dir"})
        for f in sorted(filenames):
            full = base / f
            if full.is_symlink() or not full.is_file():
                continue
            rel = full.relative_to(root).as_posix()
            if is_blocked(rel):
                continue
            entries.append({"path": rel, "type": "file", "size": full.stat().st_size})
            if len(entries) >= MAX_TREE_ENTRIES:
                truncated = True
                break
        if truncated:
            break
    return {"project": root.name, "entries": entries, "truncated": truncated}


def changes(project_dir: Path) -> dict[str, Any]:
    """Tracked files that differ from the latest checkpoint, plus files created since it.

    Returns ``{"checkpoint": sha|None, "files": [{path, status, added, removed}]}``.
    ``status`` is ``modified``, ``deleted`` or ``new``.
    """
    found = checkpoint.list_checkpoints(project_dir, limit=1)
    if not found:
        return {"checkpoint": None, "files": []}
    cp = found[0]
    name = project_dir.name
    prefix = f"projects/{name}/"
    workspace = workspace_root()
    out: dict[str, dict[str, Any]] = {}

    status_out = checkpoint._git(
        workspace, "-c", "core.quotepath=off", "diff", "--name-status", cp.sha, "--", f"projects/{name}")
    for line in status_out.splitlines():
        code, _, path = line.partition("\t")
        if not path.startswith(prefix):
            continue
        rel = path[len(prefix):]
        if is_blocked(rel):
            continue
        out[rel] = {"path": rel, "status": "deleted" if code.startswith("D") else "modified",
                    "added": 0, "removed": 0}

    num_out = checkpoint._git(
        workspace, "-c", "core.quotepath=off", "diff", "--numstat", cp.sha, "--", f"projects/{name}")
    for line in num_out.splitlines():
        parts = line.split("\t", 2)
        if len(parts) != 3 or not parts[2].startswith(prefix):
            continue
        rel = parts[2][len(prefix):]
        if rel in out:
            out[rel]["added"] = int(parts[0]) if parts[0].isdigit() else 0
            out[rel]["removed"] = int(parts[1]) if parts[1].isdigit() else 0

    # The checkpoint subject ends with the task id (see checkpoint._message).
    task_id = cp.message.rsplit(" ", 1)[-1] if cp.message else ""
    if task_id:
        try:
            plan = manifest.preview(project_dir, task_id)
        except manifest.ManifestError:
            plan = {"new_files": []}
        for rel in plan["new_files"]:
            if rel not in out and not is_blocked(rel):
                out[rel] = {"path": rel, "status": "new", "added": 0, "removed": 0}

    files = sorted(out.values(), key=lambda f: f["path"])
    return {"checkpoint": cp.sha, "files": files}


def preview(project_dir: Path, rel: str) -> dict[str, Any]:
    """Read-only preview of one project file. Text only; at most MAX_PREVIEW_BYTES are returned."""
    if not isinstance(rel, str) or not rel or len(rel) > 1024 or "\0" in rel:
        raise FileViewError("invalid path")
    try:
        target = project_path(project_dir, rel)
    except PermissionError as exc:
        raise FileViewError(str(exc), status=403) from exc
    if is_blocked(target.relative):
        raise FileViewError("this file is not available for preview", status=403)
    if target.absolute.is_symlink() or not target.absolute.is_file():
        raise FileViewError("file not found", status=404)
    size = target.absolute.stat().st_size
    with target.absolute.open("rb") as fh:
        head = fh.read(MAX_PREVIEW_BYTES)
    if b"\0" in head[:8192]:
        return {"path": target.relative, "size": size, "binary": True, "truncated": False, "content": None}
    return {"path": target.relative, "size": size, "binary": False,
            "truncated": size > MAX_PREVIEW_BYTES,
            "content": head.decode("utf-8", errors="replace")}

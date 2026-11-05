"""Path resolution for the coding agent.

The agent is only allowed to touch files inside ``projects/<name>/``.  Every
path that reaches the SDK is resolved here and verified to stay inside that
project, including ``..`` escapes, absolute paths and symlinks.
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from app.config import PROJECT_ROOT


@dataclass(frozen=True)
class ProjectPath:
    """A path that has been resolved and verified to live inside a project."""

    project: str
    absolute: Path
    relative: str  # relative to the project root, forward slashes

    def __post_init__(self) -> None:
        object.__setattr__(self, "relative", self.relative.replace("\\", "/"))


def resolve_project(name: str) -> Path:
    """Return the absolute directory for ``projects/<name>``.

    Raises ``ValueError`` for empty names, names that escape the workspace
    (``..``, absolute paths, ``//``) or names that resolve outside ``projects/``.
    """
    if not name or not isinstance(name, str):
        raise ValueError("project name must be a non-empty string")

    # Reject anything that tries to escape the workspace before we even touch
    # the filesystem: ``..`` segments, absolute paths, drive letters, nulls.
    if os.path.isabs(name):
        raise ValueError(f"project name must be relative: {name!r}")
    if name != os.path.normpath(name):
        raise ValueError(f"project name must not contain '..': {name!r}")
    if any(part in ("", ".", "..") for part in name.replace("\\", "/").split("/")):
        raise ValueError(f"project name must not contain '..': {name!r}")
    if "\x00" in name:
        raise ValueError("project name must not contain null bytes")

    projects_root = (PROJECT_ROOT / "projects").resolve()
    candidate = (projects_root / name).resolve()

    # Symlinks are resolved by ``Path.resolve``; verify we are still inside.
    if not _is_inside(projects_root, candidate):
        raise ValueError(f"project {name!r} resolves outside the workspace")

    if not candidate.exists():
        raise ValueError(f"project {name!r} does not exist")
    if not candidate.is_dir():
        raise ValueError(f"project {name!r} is not a directory")

    return candidate


def is_inside(project: Path, path: str | Path) -> bool:
    """Return True if ``path`` resolves inside ``project``.

    Accepts relative paths (relative to ``project``), absolute paths, and
    paths containing ``..``.  Symlinks are followed and checked too.
    """
    project = project.resolve()
    raw = str(path)
    if os.path.isabs(raw):
        candidate = Path(raw).resolve()
    else:
        candidate = (project / raw).resolve()
    return _is_inside(project, candidate)


def _is_inside(parent: Path, child: Path) -> bool:
    try:
        child.relative_to(parent)
        return True
    except ValueError:
        return False


def project_path(project: str | Path, path: str) -> ProjectPath:
    """Resolve ``path`` relative to a project and verify containment.

    Raises ``PermissionError`` (a security decision, not a bug) if the path
    escapes the project.
    """
    project_abs = resolve_project(project) if isinstance(project, str) else Path(project).resolve()
    raw = str(path)

    if os.path.isabs(raw):
        candidate = Path(raw).resolve()
    else:
        candidate = (project_abs / raw).resolve()

    if not _is_inside(project_abs, candidate):
        raise PermissionError(f"path {path!r} escapes project {project_abs.name}")

    return ProjectPath(
        project=project_abs.name,
        absolute=candidate,
        relative=str(candidate.relative_to(project_abs)),
    )
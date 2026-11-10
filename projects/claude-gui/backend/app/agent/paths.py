"""Path rules for the coding agent.

The agent may only touch files inside ``projects/<name>/``. Every path that
reaches a tool is resolved here (``..``, absolute paths, drive letters and
symlinks included) and checked against the project folder.
"""
from __future__ import annotations

import os
import re
from dataclasses import dataclass
from pathlib import Path

# Workspace root (the folder that holds CLAUDE.md and projects/).
# Normally found automatically; tests may set it to a temporary workspace.
PROJECT_ROOT: Path | None = None

_NAME_RE = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,63}")
_SAFE_ENV_SUFFIXES = (".example", ".sample", ".template")


@dataclass(frozen=True)
class ProjectPath:
    """A path that was resolved and verified to live inside a project."""

    project: str
    absolute: Path
    relative: str  # relative to the project folder, forward slashes


def workspace_root() -> Path:
    if PROJECT_ROOT is not None:
        return Path(PROJECT_ROOT).resolve()
    env = os.environ.get("CLAUDE_WORKSPACE_ROOT")
    if env:
        return Path(env).resolve()
    for parent in Path(__file__).resolve().parents:
        if (parent / "CLAUDE.md").is_file() and (parent / "projects").is_dir():
            return parent
    raise RuntimeError(
        "Workspace root not found (needs CLAUDE.md and projects/). "
        "Set CLAUDE_WORKSPACE_ROOT."
    )


def projects_dir() -> Path:
    return (workspace_root() / "projects").resolve()


def _within(parent: Path, child: Path) -> bool:
    return child == parent or parent in child.parents


def _resolve(path, base: Path) -> Path | None:
    """Resolve ``path`` (relative paths are taken relative to ``base``)."""
    try:
        p = Path(os.fspath(path))
        if not p.is_absolute():
            p = Path(base) / p
        return p.resolve()
    except (OSError, ValueError, TypeError):
        return None


def resolve_project(name: str) -> Path:
    """Return the absolute folder of ``projects/<name>``.

    Raises ``ValueError`` for bad names (separators, ``..``, drive letters,
    absolute paths, null bytes), missing projects, or a project folder that
    is really a link pointing outside ``projects/``.
    """
    if not isinstance(name, str) or not _NAME_RE.fullmatch(name):
        raise ValueError(f"invalid project name: {name!r}")
    root = projects_dir()
    candidate = (root / name).resolve()
    if candidate.parent != root:
        raise ValueError(f"project {name!r} resolves outside projects/")
    if not candidate.is_dir():
        raise ValueError(f"project {name!r} does not exist")
    return candidate


def is_inside(project: Path, path, base: Path | None = None) -> bool:
    """True if ``path`` resolves inside ``project``.

    Relative paths are resolved against ``base`` (the folder the agent runs
    in), or against the project when ``base`` is not given. Symlinks are
    followed.
    """
    project = Path(project).resolve()
    resolved = _resolve(path, Path(base) if base else project)
    return resolved is not None and _within(project, resolved)


def project_path(project: str | Path, path, base: Path | None = None) -> ProjectPath:
    """Resolve ``path`` and verify it is inside the project.

    Raises ``PermissionError`` if it escapes (a security decision, not a bug).
    """
    project_dir = resolve_project(project) if isinstance(project, str) else Path(project).resolve()
    resolved = _resolve(path, Path(base) if base else project_dir)
    if resolved is None or not _within(project_dir, resolved):
        raise PermissionError(f"path {str(path)!r} is outside project {project_dir.name!r}")
    return ProjectPath(
        project=project_dir.name,
        absolute=resolved,
        relative=resolved.relative_to(project_dir).as_posix(),
    )


def is_secret_path(raw) -> bool:
    """True for ``.env`` style files (``.env.example`` and friends are fine)."""
    name = str(raw).replace("\\", "/").rsplit("/", 1)[-1].lower()
    return name.startswith(".env") and not name.endswith(_SAFE_ENV_SUFFIXES)

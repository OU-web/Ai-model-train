"""Git checkpoint service for coding-agent runs.

Every task run saves a git checkpoint of the project before the agent starts,
so any run can be undone.  The checkpoint is a commit on the project's own
branch; ``undo`` rolls the working tree back to it.
"""
from __future__ import annotations

import logging
import subprocess
from dataclasses import dataclass
from pathlib import Path

logger = logging.getLogger(__name__)


@dataclass
class Checkpoint:
    sha: str
    message: str
    branch: str


def _git(project_dir: Path, *args: str, timeout: float = 30.0) -> str:
    """Run a git command inside ``project_dir`` and return stdout."""
    proc = subprocess.run(
        ["git", *args],
        cwd=str(project_dir),
        capture_output=True,
        text=True,
        timeout=timeout,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} failed: {proc.stderr.strip()}")
    return proc.stdout.strip()


def ensure_repo(project_dir: Path) -> None:
    """Make sure the project folder is a git repository (init if needed)."""
    if (project_dir / ".git").is_dir():
        return
    _git(project_dir, "init", "-q")


def current_branch(project_dir: Path) -> str:
    try:
        return _git(project_dir, "rev-parse", "--abbrev-ref", "HEAD") or "main"
    except RuntimeError:
        return "main"


def create(project_dir: Path, task_id: str) -> Checkpoint | None:
    """Stage everything and commit a checkpoint for ``task_id``.

    Returns ``None`` when git is unavailable or the commit produced no diff
    (nothing to save).  Never raises.
    """
    try:
        ensure_repo(project_dir)
        branch = current_branch(project_dir)
        _git(project_dir, "add", "-A")
        message = f"claude-gui checkpoint before task {task_id}"
        try:
            sha = _git(project_dir, "commit", "-q", "--allow-empty", "-m", message)
        except RuntimeError as exc:
            logger.debug("checkpoint commit skipped for %s: %s", project_dir.name, exc)
            return None
        sha = sha.splitlines()[0] if sha else ""
        if not sha:
            return None
        return Checkpoint(sha=sha, message=message, branch=branch)
    except Exception as exc:  # pragma: no cover - defensive
        logger.warning("checkpoint creation failed for %s: %s", project_dir.name, exc)
        return None


def undo(project_dir: Path, checkpoint: Checkpoint) -> bool:
    """Reset the working tree to ``checkpoint.sha``.

    Returns True on success.  ``--hard`` is used so the tree matches the
    checkpoint exactly; the checkpoint itself is left in history so it can be
    recovered with ``git reflog``.
    """
    try:
        _git(project_dir, "reset", "--hard", checkpoint.sha)
        return True
    except Exception as exc:  # pragma: no cover - defensive
        logger.warning("checkpoint undo failed for %s: %s", project_dir.name, exc)
        return False


def list_checkpoints(project_dir: Path) -> list[Checkpoint]:
    """Return the most recent checkpoints (commit messages we wrote)."""
    try:
        ensure_repo(project_dir)
        branch = current_branch(project_dir)
        out = _git(
            project_dir,
            "log",
            "--format=%H|%s",
            "--grep=claude-gui checkpoint before task",
            "-n",
            "20",
        )
    except RuntimeError:
        return []
    results: list[Checkpoint] = []
    for line in out.splitlines():
        if "|" not in line:
            continue
        sha, subject = line.split("|", 1)
        results.append(Checkpoint(sha=sha, message=subject, branch=branch))
    return results
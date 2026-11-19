"""Git checkpoint service for coding-agent runs.

Every task run saves a git checkpoint of the project before the agent starts,
so a run can be undone.  Checkpoints are commits in the *workspace* repo (the
folder that holds ``projects/``); each one touches only ``projects/<name>``,
so other projects and the rest of the workspace are never reset or staged.

What goes into a checkpoint:
- only files under ``projects/<name>`` that git does not ignore (``.gitignore``);
- never ``.env`` files, never executables/archives/databases (``_NEVER_STAGE``),
  never files larger than ``MAX_CHECKPOINT_BYTES``.
"""
from __future__ import annotations

import logging
import subprocess
from dataclasses import dataclass
from pathlib import Path

from app.agent import manifest
from app.agent.paths import workspace_root
from app.settings_store import load_settings

logger = logging.getLogger(__name__)

_IDENTITY = ("-c", "user.name=claude-gui", "-c", "user.email=claude-gui@localhost")
_MARKER = "checkpoint: "
_SUFFIX = " before agent run"
_EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904"  # git's well-known empty tree

# Files larger than this are never checkpointed.
MAX_CHECKPOINT_BYTES = 5 * 1024 * 1024  # fallback; the live value is agent.checkpoint_skip_mb


def _max_checkpoint_bytes() -> int:
    """Size cap read from settings at call time (default 5 MB)."""
    try:
        return load_settings().agent.checkpoint_skip_mb * 1024 * 1024
    except Exception:  # never block a checkpoint on a settings read
        return MAX_CHECKPOINT_BYTES
# Never checkpointed, whatever their size: installers, binaries, archives, databases.
_NEVER_STAGE = frozenset({".msi", ".exe", ".zip", ".rar", ".7z", ".iso", ".db", ".sqlite"})


@dataclass
class Checkpoint:
    sha: str
    message: str
    branch: str


def _git(cwd: Path, *args: str, timeout: float = 30.0) -> str:
    """Run a git command in ``cwd`` and return stripped stdout."""
    proc = subprocess.run(
        ["git", *args],
        cwd=str(cwd),
        capture_output=True,
        text=True,
        timeout=timeout,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} failed: {proc.stderr.strip()}")
    return proc.stdout.strip()


def ensure_repo(path: Path) -> None:
    """Make sure ``path`` is a git repository (init if needed)."""
    if (path / ".git").exists():
        return
    _git(path, "init", "-q")


def current_branch(path: Path) -> str:
    try:
        return _git(path, "rev-parse", "--abbrev-ref", "HEAD") or "main"
    except RuntimeError:
        return "main"


def _pathspecs(name: str) -> list[str]:
    """Pathspecs for one project: its folder, minus ``.env`` files at any depth."""
    base = f"projects/{name}"
    return [base, f":(exclude,glob){base}/**/.env", f":(exclude,glob){base}/**/.env.*"]


def _head(workspace: Path) -> str | None:
    try:
        return _git(workspace, "rev-parse", "-q", "--verify", "HEAD") or None
    except RuntimeError:
        return None


def _staged_checkpoint_paths(workspace: Path, name: str) -> list[str]:
    """Staged paths under this project that may go into a checkpoint.

    Filtering the staged list (not glob excludes) makes the extension check
    case-insensitive. Size is checked on the file; deleted files have no size.
    """
    base = f"projects/{name}"
    staged = _git(
        workspace, "-c", "core.quotepath=off", "diff", "--cached", "--name-only", "--", base,
    ).splitlines()
    keep: list[str] = []
    drop: list[str] = []
    for rel in staged:
        if not rel:
            continue
        path = workspace / rel
        oversize = False
        try:
            oversize = path.is_file() and path.stat().st_size > _max_checkpoint_bytes()
        except OSError:
            oversize = False
        if Path(rel).suffix.lower() in _NEVER_STAGE or oversize:
            drop.append(rel)
        else:
            keep.append(rel)
    # Unstage the rest so the index matches what gets committed.
    for i in range(0, len(drop), 100):
        _git(workspace, "reset", "-q", "--", *drop[i:i + 100])
    return keep


def _message(name: str, task_id: str) -> str:
    return f"{_MARKER}{name}{_SUFFIX} {task_id}"


def create(project_dir: Path, task_id: str) -> Checkpoint | None:
    """Commit the allowed current state of ``projects/<name>`` in the workspace repo.

    Returns ``None`` when git is unavailable or the commit fails.  Never raises.
    """
    name = project_dir.name
    try:
        workspace = workspace_root()
        ensure_repo(workspace)
        branch = current_branch(workspace)
        # Stage only this project; .gitignore is respected by `git add`.
        _git(workspace, "add", "-A", "--", *_pathspecs(name))
        paths = _staged_checkpoint_paths(workspace, name)
        message = _message(name, task_id)
        identity = _IDENTITY
        if paths:
            # --only commits exactly these paths, even if other paths are staged.
            _git(workspace, *identity, "commit", "-q", "--only", "-m", message, "--", *paths)
        else:
            # Nothing allowed changed: record an empty checkpoint on top of HEAD.
            parent = _head(workspace)
            tree = _git(workspace, "rev-parse", f"{parent}^{{tree}}") if parent else _EMPTY_TREE
            args = ["commit-tree", tree, "-m", message]
            if parent:
                args += ["-p", parent]
            # commit-tree prints the new sha; move the branch onto it.
            sha = _git(workspace, *identity, *args)
            _git(workspace, "update-ref", "HEAD", sha)
        sha = _git(workspace, "rev-parse", "HEAD")
        if sha:
            # Record which files existed before the run, so undo can tell new files apart.
            manifest.write_manifest(project_dir, task_id)
        return Checkpoint(sha=sha, message=message, branch=branch) if sha else None
    except Exception as exc:  # defensive: a checkpoint must never break a task
        logger.warning("checkpoint creation failed for %s: %s", name, exc)
        return None


def undo(project_dir: Path, checkpoint: Checkpoint) -> bool:
    """Restore the tracked files of ``projects/<name>`` to ``checkpoint``.

    Only this project's paths are touched.  Files the run *created* are left in
    place; deleting them needs an explicit confirmation, so it is not done here.
    """
    name = project_dir.name
    try:
        workspace = workspace_root()
        _git(workspace, "checkout", checkpoint.sha, "--", f"projects/{name}")
        return True
    except Exception as exc:
        logger.warning("checkpoint undo failed for %s: %s", name, exc)
        return False


def list_checkpoints(project_dir: Path, limit: int = 20) -> list[Checkpoint]:
    """Return the most recent checkpoints written for this project."""
    name = project_dir.name
    try:
        workspace = workspace_root()
        ensure_repo(workspace)
        branch = current_branch(workspace)
        out = _git(
            workspace,
            "log",
            "--format=%H|%s",
            "--fixed-strings",
            f"--grep={_MARKER}{name}{_SUFFIX}",
            "-n",
            str(limit),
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

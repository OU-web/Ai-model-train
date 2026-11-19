"""M6 checkpoint tests: real git commits in a temporary workspace."""
import shutil
import subprocess
from pathlib import Path

import pytest

from app.agent import checkpoint, paths

pytestmark = pytest.mark.skipif(shutil.which("git") is None, reason="git not installed")


@pytest.fixture
def ws(tmp_path: Path, monkeypatch) -> Path:
    root = tmp_path / "ws"
    proj = root / "projects" / "demo"
    proj.mkdir(parents=True)
    (root / "CLAUDE.md").write_text("rules")
    (proj / "app.py").write_text("v1")
    monkeypatch.setattr(paths, "PROJECT_ROOT", root)
    return root


def _proj(ws: Path) -> Path:
    return ws / "projects" / "demo"


def _git(ws: Path, *args: str) -> str:
    return subprocess.run(
        ["git", *args], cwd=ws, capture_output=True, text=True, check=True
    ).stdout.strip()


def test_create_commits_project_and_returns_sha(ws):
    cp = checkpoint.create(_proj(ws), "task1")
    assert cp is not None
    assert len(cp.sha) == 40
    assert "demo" in cp.message and "task1" in cp.message
    tracked = _git(ws, "ls-tree", "-r", "--name-only", "HEAD")
    assert "projects/demo/app.py" in tracked


def test_create_excludes_env_files(ws):
    (_proj(ws) / ".env").write_text("SECRET=1")
    (_proj(ws) / ".env.local").write_text("SECRET=2")
    checkpoint.create(_proj(ws), "task2")
    tracked = _git(ws, "ls-tree", "-r", "--name-only", "HEAD")
    assert "projects/demo/.env" not in tracked
    assert "projects/demo/.env.local" not in tracked


def test_create_does_not_commit_other_projects(ws):
    other = ws / "projects" / "other"
    other.mkdir()
    (other / "x.txt").write_text("not mine")
    checkpoint.create(_proj(ws), "task3")
    tracked = _git(ws, "ls-tree", "-r", "--name-only", "HEAD")
    assert "projects/other/x.txt" not in tracked


def test_list_returns_checkpoints_for_this_project(ws):
    first = checkpoint.create(_proj(ws), "a")
    (_proj(ws) / "app.py").write_text("v2")
    second = checkpoint.create(_proj(ws), "b")
    found = checkpoint.list_checkpoints(_proj(ws))
    shas = [c.sha for c in found]
    assert shas[:2] == [second.sha, first.sha]


def test_undo_restores_tracked_files(ws):
    cp = checkpoint.create(_proj(ws), "undo1")
    (_proj(ws) / "app.py").write_text("changed by agent")
    assert checkpoint.undo(_proj(ws), cp) is True
    assert (_proj(ws) / "app.py").read_text() == "v1"


def test_undo_keeps_files_created_after_checkpoint(ws):
    cp = checkpoint.create(_proj(ws), "undo2")
    new_file = _proj(ws) / "created_by_run.py"
    new_file.write_text("new")
    checkpoint.undo(_proj(ws), cp)
    assert new_file.exists()


def test_undo_does_not_touch_other_projects(ws):
    other = ws / "projects" / "other"
    other.mkdir()
    (other / "x.txt").write_text("keep")
    checkpoint.ensure_repo(ws)
    _git(ws, "add", "-A")
    _git(ws, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "base")
    cp = checkpoint.create(_proj(ws), "undo3")
    (other / "x.txt").write_text("edited")
    checkpoint.undo(_proj(ws), cp)
    assert (other / "x.txt").read_text() == "edited"


def test_create_never_raises_when_workspace_missing(tmp_path, monkeypatch):
    monkeypatch.setattr(paths, "PROJECT_ROOT", None)
    monkeypatch.delenv("CLAUDE_WORKSPACE_ROOT", raising=False)
    monkeypatch.setattr(checkpoint, "workspace_root", lambda: tmp_path / "nope" / "x")
    assert checkpoint.create(tmp_path / "demo", "t") is None

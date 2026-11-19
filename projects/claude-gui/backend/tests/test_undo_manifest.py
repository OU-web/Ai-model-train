"""Undo part 2: file manifests and moving run-created files to trash. Real git, temp workspace, never deletes."""
import shutil
from pathlib import Path

import pytest

from app.agent import checkpoint, manifest, paths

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


def _checkpoint(ws: Path, task_id: str = "task1") -> None:
    cp = checkpoint.create(_proj(ws), task_id)
    assert cp is not None


def test_create_writes_manifest_of_pre_run_files(ws):
    (_proj(ws) / "old.txt").write_text("before")
    _checkpoint(ws)
    data = manifest.load_manifest("task1")
    assert data is not None
    assert sorted(data["files"]) == ["app.py", "old.txt"]
    assert data["truncated"] is False


def test_preview_lists_only_files_created_after_checkpoint(ws):
    _checkpoint(ws)
    (_proj(ws) / "new_one.py").write_text("x")
    (_proj(ws) / "sub").mkdir()
    (_proj(ws) / "sub" / "new_two.py").write_text("y")
    result = manifest.preview(_proj(ws), "task1")
    assert result["new_files"] == ["new_one.py", "sub/new_two.py"]
    assert result["complete"] is True
    assert result["can_move_new_files"] is True
    assert "app.py" in result["restore"]


def test_preview_never_lists_env_files_as_new(ws):
    _checkpoint(ws)
    (_proj(ws) / ".env").write_text("SECRET=1")
    (_proj(ws) / ".env.local").write_text("SECRET=2")
    result = manifest.preview(_proj(ws), "task1")
    assert result["new_files"] == []


def test_preview_without_manifest_raises(ws):
    with pytest.raises(manifest.ManifestError):
        manifest.preview(_proj(ws), "never-ran")


def test_trash_moves_file_and_never_deletes(ws):
    _checkpoint(ws)
    src = _proj(ws) / "new_one.py"
    src.write_text("keep me")
    result = manifest.trash_new_files(_proj(ws), "task1", ["new_one.py"])
    assert result["moved"] == 1
    assert not src.exists()
    moved = manifest.TRASH_DIR / "task1" / "new_one.py"
    assert moved.read_text() == "keep me"


def test_trash_keeps_both_files_on_name_clash(ws):
    _checkpoint(ws)
    dest = manifest.TRASH_DIR / "task1"
    dest.mkdir(parents=True)
    (dest / "dup.py").write_text("older")
    (_proj(ws) / "dup.py").write_text("newer")
    manifest.trash_new_files(_proj(ws), "task1", ["dup.py"])
    assert (dest / "dup.py").read_text() == "older"
    assert (dest / "dup.1.py").read_text() == "newer"


@pytest.mark.parametrize("bad", [".env", "sub/.env.prod", "../CLAUDE.md", "/etc/passwd"])
def test_trash_refuses_secrets_and_escapes(ws, bad):
    _checkpoint(ws)
    with pytest.raises(manifest.ManifestError):
        manifest.trash_new_files(_proj(ws), "task1", [bad])


def test_trash_refuses_over_cap(ws):
    _checkpoint(ws)
    too_many = [f"f{i}.txt" for i in range(manifest.MAX_TRASH_FILES + 1)]
    with pytest.raises(manifest.ManifestError):
        manifest.trash_new_files(_proj(ws), "task1", too_many)


def test_truncated_manifest_blocks_moving(ws, monkeypatch):
    monkeypatch.setattr(manifest, "MAX_LISTED_FILES", 1)
    _checkpoint(ws)
    data = manifest.load_manifest("task1")
    assert data["truncated"] is True
    (_proj(ws) / "new.py").write_text("x")
    result = manifest.preview(_proj(ws), "task1")
    assert result["complete"] is False
    assert result["can_move_new_files"] is False


@pytest.mark.parametrize("bad", ["../escape", "a/b", "", "x" * 65, "has space"])
def test_bad_task_id_rejected(bad):
    with pytest.raises(manifest.ManifestError):
        manifest.manifest_path(bad)
    assert manifest.load_manifest(bad) is None


def test_write_manifest_never_raises_on_bad_task_id(ws):
    assert manifest.write_manifest(_proj(ws), "../bad") is None

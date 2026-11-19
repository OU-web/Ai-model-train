"""Undo routes: preview and remove_new_files. Real git in a temp workspace; agent state is faked."""
import shutil
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.agent import checkpoint, manifest, paths
from app.main import app
from app.routes import agent as agent_routes
from app.security import API_TOKEN

pytestmark = pytest.mark.skipif(shutil.which("git") is None, reason="git not installed")

client = TestClient(app)
ORIGIN = "http://localhost:5173"
HOST = "localhost:5173"
TASK = "task-undo-1"


def _auth(**extra):
    headers = {"Origin": ORIGIN, "Host": HOST, "X-API-TOKEN": API_TOKEN}
    headers.update(extra)
    return headers


@pytest.fixture
def run(tmp_path: Path, monkeypatch):
    """A finished run on projects/demo with a real checkpoint and manifest."""
    root = tmp_path / "ws"
    proj = root / "projects" / "demo"
    proj.mkdir(parents=True)
    (root / "CLAUDE.md").write_text("rules")
    (proj / "app.py").write_text("v1")
    monkeypatch.setattr(paths, "PROJECT_ROOT", root)
    cp = checkpoint.create(proj, TASK)
    assert cp is not None
    state = SimpleNamespace(done=True, checkpoint=cp.sha, project="demo")
    monkeypatch.setattr(agent_routes.agent_runner, "get_state",
                        lambda tid: state if tid == TASK else None)
    return proj


def test_preview_lists_new_files(run):
    (run / "generated.py").write_text("new")
    r = client.get(f"/api/v1/coding-agent/undo/{TASK}/preview", headers=_auth())
    assert r.status_code == 200
    body = r.json()
    assert body["new_files"] == ["generated.py"]
    assert body["can_move_new_files"] is True


def test_preview_unknown_task_is_404(run):
    r = client.get("/api/v1/coding-agent/undo/nope/preview", headers=_auth())
    assert r.status_code == 404


def test_undo_default_keeps_new_files(run):
    (run / "generated.py").write_text("new")
    (run / "app.py").write_text("changed by run")
    r = client.post(f"/api/v1/coding-agent/undo/{TASK}", headers=_auth(),
                    json={"confirm": True})
    assert r.status_code == 200
    assert r.json()["new_files_moved"] == 0
    assert (run / "generated.py").exists()
    assert (run / "app.py").read_text() == "v1"


def test_undo_remove_new_files_moves_to_trash(run):
    (run / "generated.py").write_text("new")
    (run / "app.py").write_text("changed by run")
    r = client.post(f"/api/v1/coding-agent/undo/{TASK}", headers=_auth(),
                    json={"confirm": True, "remove_new_files": True})
    assert r.status_code == 200
    assert r.json()["new_files_moved"] == 1
    assert not (run / "generated.py").exists()
    assert (manifest.TRASH_DIR / TASK / "generated.py").read_text() == "new"
    assert (run / "app.py").read_text() == "v1"


def test_undo_remove_new_files_refused_when_manifest_incomplete(tmp_path, monkeypatch):
    """A truncated manifest must block trashing: 409, nothing moved, checkpoint not restored."""
    root = tmp_path / "ws"
    proj = root / "projects" / "demo"
    proj.mkdir(parents=True)
    (root / "CLAUDE.md").write_text("rules")
    (proj / "app.py").write_text("v1")
    monkeypatch.setattr(paths, "PROJECT_ROOT", root)
    monkeypatch.setattr(manifest, "MAX_LISTED_FILES", 1)  # forces truncated=True at checkpoint
    cp = checkpoint.create(proj, TASK)
    assert cp is not None
    state = SimpleNamespace(done=True, checkpoint=cp.sha, project="demo")
    monkeypatch.setattr(agent_routes.agent_runner, "get_state",
                        lambda tid: state if tid == TASK else None)
    (proj / "generated.py").write_text("new")
    (proj / "app.py").write_text("changed by run")
    r = client.post(f"/api/v1/coding-agent/undo/{TASK}", headers=_auth(),
                    json={"confirm": True, "remove_new_files": True})
    assert r.status_code == 409
    assert (proj / "generated.py").exists()
    assert (proj / "app.py").read_text() == "changed by run"  # restore did not run either


def test_undo_requires_confirm(run):
    r = client.post(f"/api/v1/coding-agent/undo/{TASK}", headers=_auth(),
                    json={"remove_new_files": True})
    assert r.status_code == 400


def test_failed_restore_never_trashes_new_files(run, monkeypatch):
    """Restore runs first: if it fails, new files stay where they are."""
    (run / "generated.py").write_text("new")
    monkeypatch.setattr(agent_routes.checkpoint, "undo", lambda *_a, **_k: False)
    r = client.post(f"/api/v1/coding-agent/undo/{TASK}", headers=_auth(),
                    json={"confirm": True, "remove_new_files": True})
    assert r.status_code == 500
    assert (run / "generated.py").read_text() == "new"
    assert not (manifest.TRASH_DIR / TASK / "generated.py").exists()

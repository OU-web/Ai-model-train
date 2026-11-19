"""M6 checkpoint limits and the undo route, run against a temporary workspace repo.

Nothing here touches the real workspace repo: checkpoint.workspace_root is pointed at a tmp folder.
"""
import subprocess
import uuid

import pytest
from fastapi.testclient import TestClient

from app.agent import checkpoint
from app.agent.runner import TaskState, agent_runner
from app.main import app
from app.security import API_TOKEN

HEADERS = {"Origin": "http://localhost:5173", "Host": "localhost:5173", "X-API-TOKEN": API_TOKEN}
SIX_MB = 6 * 1024 * 1024

client = TestClient(app)


@pytest.fixture
def ws(tmp_path, monkeypatch):
    """A temp workspace with projects/demo and a root .gitignore that ignores *.log."""
    root = tmp_path / "ws"
    project = root / "projects" / "demo"
    project.mkdir(parents=True)
    (root / ".gitignore").write_text("*.log\n", encoding="utf-8")
    (project / "app.py").write_text("print('v1')\n", encoding="utf-8")
    monkeypatch.setattr(checkpoint, "workspace_root", lambda: root)
    return root, project


def _tracked(root):
    out = subprocess.run(
        ["git", "ls-tree", "-r", "--name-only", "HEAD", "--", "projects/demo"],
        cwd=root, capture_output=True, text=True, check=True,
    ).stdout
    return set(out.split())


def _staged(root):
    out = subprocess.run(
        ["git", "diff", "--cached", "--name-only"], cwd=root, capture_output=True, text=True, check=True,
    ).stdout
    return set(out.split())


def test_limits_skip_big_msi_zip_and_ignored_files(ws):
    root, project = ws
    (project / "big.bin").write_bytes(b"0" * SIX_MB)           # over 5 MB
    (project / "setup.msi").write_bytes(b"MSI")                 # never staged
    (project / "SETUP.MSI").write_bytes(b"MSI")                 # upper case, never staged
    (project / "pack.zip").write_bytes(b"PK")                   # never staged
    (project / "debug.log").write_text("x", encoding="utf-8")   # gitignored
    (project / "notes.txt").write_text("small", encoding="utf-8")

    cp = checkpoint.create(project, "t-limits")

    assert cp is not None
    assert _tracked(root) == {"projects/demo/app.py", "projects/demo/notes.txt"}
    assert _staged(root) == set(), "nothing may be left staged"
    # The files stay on disk; they are only kept out of the checkpoint.
    assert (project / "big.bin").stat().st_size == SIX_MB
    assert (project / "setup.msi").exists()


def test_checkpoint_with_nothing_allowed_still_records_a_commit(ws):
    root, project = ws
    (project / "only.msi").write_bytes(b"MSI")
    first = checkpoint.create(project, "t-first")
    assert first is not None
    second = checkpoint.create(project, "t-second")
    assert second is not None
    assert second.sha != first.sha
    assert _tracked(root) == {"projects/demo/app.py"}


def test_other_projects_are_not_checkpointed(ws):
    root, project = ws
    other = root / "projects" / "other"
    other.mkdir()
    (other / "x.txt").write_text("other", encoding="utf-8")
    checkpoint.create(project, "t-scope")
    assert all(path.startswith("projects/demo/") for path in _tracked(root))


def test_undo_route_requires_confirm(ws):
    state = TaskState(task_id="u1", project="demo", done=True, checkpoint="a" * 40)
    agent_runner.tasks[state.task_id] = state
    try:
        resp = client.post("/api/v1/coding-agent/undo/u1", json={"confirm": False}, headers=HEADERS)
        assert resp.status_code == 400, resp.text
    finally:
        agent_runner.tasks.pop(state.task_id, None)


def test_undo_route_unknown_task_is_404():
    resp = client.post("/api/v1/coding-agent/undo/nope", json={"confirm": True}, headers=HEADERS)
    assert resp.status_code == 404


def test_undo_route_needs_token():
    no_token = {k: v for k, v in HEADERS.items() if k != "X-API-TOKEN"}
    resp = client.post("/api/v1/coding-agent/undo/nope", json={"confirm": True}, headers=no_token)
    assert resp.status_code == 401


def test_undo_route_restores_tracked_file(ws, monkeypatch):
    root, project = ws
    from app.routes import agent as agent_routes

    cp = checkpoint.create(project, "t-undo")
    assert cp is not None
    (project / "app.py").write_text("print('v2 changed by agent')\n", encoding="utf-8")

    task_id = uuid.uuid4().hex[:12]
    state = TaskState(task_id=task_id, project="demo", done=True, checkpoint=cp.sha)
    agent_runner.tasks[task_id] = state
    monkeypatch.setattr(agent_routes, "resolve_project", lambda name: project)
    try:
        resp = client.post(f"/api/v1/coding-agent/undo/{task_id}", json={"confirm": True}, headers=HEADERS)
        assert resp.status_code == 200, resp.text
        assert (project / "app.py").read_text(encoding="utf-8") == "print('v1')\n"
    finally:
        agent_runner.tasks.pop(task_id, None)


def test_undo_route_refuses_task_without_checkpoint(ws, monkeypatch):
    _, project = ws
    task_id = uuid.uuid4().hex[:12]
    agent_runner.tasks[task_id] = TaskState(task_id=task_id, project="demo", done=True, checkpoint=None)
    try:
        resp = client.post(f"/api/v1/coding-agent/undo/{task_id}", json={"confirm": True}, headers=HEADERS)
        assert resp.status_code == 409, resp.text
    finally:
        agent_runner.tasks.pop(task_id, None)

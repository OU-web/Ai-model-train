"""M7e project file routes: tree, changes since checkpoint, read-only preview. Real git in a temp workspace."""
import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.agent import checkpoint, paths, project_files
from app.main import app
from app.security import API_TOKEN

pytestmark = pytest.mark.skipif(shutil.which("git") is None, reason="git not installed")

client = TestClient(app)
ORIGIN = "http://localhost:5173"
HOST = "localhost:5173"
TASK = "task-m7e-1"


def _auth(**extra):
    headers = {"Origin": ORIGIN, "Host": HOST, "X-API-TOKEN": API_TOKEN}
    headers.update(extra)
    return headers


@pytest.fixture
def ws(tmp_path: Path, monkeypatch):
    """Workspace with projects/demo, a secret file and a skipped folder. Patched to use it."""
    root = tmp_path / "ws"
    proj = root / "projects" / "demo"
    proj.mkdir(parents=True)
    (root / "CLAUDE.md").write_text("rules")
    (proj / "app.py").write_bytes(b"print('v1')\n")  # bytes: no CRLF translation on Windows
    (proj / "README.md").write_text("hello\n")
    (proj / ".env").write_text("TOKEN=secret\n")
    (proj / ".env.example").write_text("TOKEN=\n")
    (proj / "deploy.pem").write_text("-----BEGIN KEY-----\n")
    (proj / "node_modules").mkdir()
    (proj / "node_modules" / "dep.js").write_text("x")
    monkeypatch.setattr(paths, "PROJECT_ROOT", root)
    return proj


def _checkpoint(proj: Path) -> None:
    cp = checkpoint.create(proj, TASK)
    assert cp is not None


def test_tree_lists_project_files_and_hides_secrets(ws):
    r = client.get("/api/v1/projects/demo/tree", headers=_auth())
    assert r.status_code == 200
    paths_listed = {e["path"] for e in r.json()["entries"]}
    assert "app.py" in paths_listed
    assert "README.md" in paths_listed
    assert ".env.example" in paths_listed
    assert ".env" not in paths_listed
    assert "deploy.pem" not in paths_listed
    assert not any(p.startswith("node_modules") for p in paths_listed)
    assert r.json()["truncated"] is False


def test_tree_marks_file_sizes(ws):
    r = client.get("/api/v1/projects/demo/tree", headers=_auth())
    app_entry = next(e for e in r.json()["entries"] if e["path"] == "app.py")
    assert app_entry["type"] == "file"
    assert app_entry["size"] == len("print('v1')\n")


def test_tree_truncates_at_cap(ws, monkeypatch):
    monkeypatch.setattr(project_files, "MAX_TREE_ENTRIES", 2)
    r = client.get("/api/v1/projects/demo/tree", headers=_auth())
    assert r.status_code == 200
    assert len(r.json()["entries"]) == 2
    assert r.json()["truncated"] is True


def test_preview_returns_text(ws):
    r = client.get("/api/v1/projects/demo/file", params={"path": "app.py"}, headers=_auth())
    assert r.status_code == 200
    body = r.json()
    assert body["content"] == "print('v1')\n"
    assert body["binary"] is False
    assert body["truncated"] is False


def test_preview_refuses_env_and_keys(ws):
    for rel in (".env", "deploy.pem", "projects/../.env"):
        r = client.get("/api/v1/projects/demo/file", params={"path": rel}, headers=_auth())
        assert r.status_code == 403, rel


def test_preview_refuses_escape_outside_project(ws):
    r = client.get("/api/v1/projects/demo/file", params={"path": "../CLAUDE.md"}, headers=_auth())
    assert r.status_code == 403


def test_preview_refuses_git_folder(ws):
    (ws / ".git").mkdir()
    (ws / ".git" / "config").write_text("[core]\n")
    r = client.get("/api/v1/projects/demo/file", params={"path": ".git/config"}, headers=_auth())
    assert r.status_code == 403


def test_preview_missing_file_is_404(ws):
    r = client.get("/api/v1/projects/demo/file", params={"path": "nope.py"}, headers=_auth())
    assert r.status_code == 404


def test_preview_truncates_large_files(ws, monkeypatch):
    monkeypatch.setattr(project_files, "MAX_PREVIEW_BYTES", 10)
    (ws / "big.txt").write_text("a" * 50)
    r = client.get("/api/v1/projects/demo/file", params={"path": "big.txt"}, headers=_auth())
    body = r.json()
    assert body["truncated"] is True
    assert body["size"] == 50
    assert body["content"] == "a" * 10


def test_preview_flags_binary(ws):
    (ws / "image.bin").write_bytes(b"\x89PNG\x00\x01\x02")
    r = client.get("/api/v1/projects/demo/file", params={"path": "image.bin"}, headers=_auth())
    assert r.json()["binary"] is True
    assert r.json()["content"] is None


def test_unknown_project_is_404(ws):
    r = client.get("/api/v1/projects/nope/tree", headers=_auth())
    assert r.status_code == 404
    r = client.get("/api/v1/projects/..%2Fws/tree", headers=_auth())
    assert r.status_code == 404


def test_changes_empty_without_checkpoint(ws):
    r = client.get("/api/v1/projects/demo/changes", headers=_auth())
    assert r.status_code == 200
    assert r.json() == {"checkpoint": None, "files": []}


def test_changes_reports_modified_and_new_files(ws):
    _checkpoint(ws)
    (ws / "app.py").write_text("print('v2')\nprint('extra')\n")
    (ws / "generated.py").write_text("new\n")
    r = client.get("/api/v1/projects/demo/changes", headers=_auth())
    assert r.status_code == 200
    body = r.json()
    assert body["checkpoint"]
    by_path = {f["path"]: f for f in body["files"]}
    assert by_path["app.py"]["status"] == "modified"
    assert by_path["app.py"]["added"] == 2
    assert by_path["app.py"]["removed"] == 1
    assert by_path["generated.py"]["status"] == "new"
    assert "README.md" not in by_path


def test_changes_reports_deleted_files(ws):
    _checkpoint(ws)
    (ws / "README.md").unlink()
    r = client.get("/api/v1/projects/demo/changes", headers=_auth())
    by_path = {f["path"]: f for f in r.json()["files"]}
    assert by_path["README.md"]["status"] == "deleted"


def test_changes_hides_secret_files(ws):
    _checkpoint(ws)
    (ws / ".env").write_text("TOKEN=changed\n")
    r = client.get("/api/v1/projects/demo/changes", headers=_auth())
    assert all(f["path"] != ".env" for f in r.json()["files"])


def test_routes_require_token(ws):
    r = client.get("/api/v1/projects/demo/tree", headers={"Origin": ORIGIN, "Host": HOST})
    assert r.status_code in (401, 403)

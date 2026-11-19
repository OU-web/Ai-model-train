"""Attack tests for POST /api/v1/coding-agent/upload and the autonomy validation (M6).

They create a throwaway project under the real projects/ folder and delete it afterwards.
Invariant after every upload: nothing outside <project>/inputs/, no reserved or unsafe names,
no blocked file types, and never a 5xx.
"""
import io
import shutil
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.agent import paths
from app.main import app
from app.security import API_TOKEN

URL = "/api/v1/coding-agent/upload"
TASK_URL = "/api/v1/coding-agent/task"
HEADERS = {"Origin": "http://localhost:5173", "Host": "localhost:5173", "X-API-TOKEN": API_TOKEN}
RESERVED = {"con", "prn", "aux", "nul"} | {f"com{i}" for i in range(1, 10)} | {f"lpt{i}" for i in range(1, 10)}
BLOCKED_EXT = {".exe", ".dll", ".msi", ".bat", ".cmd", ".ps1", ".scr", ".vbs", ".com", ".lnk"}

client = TestClient(app)


@pytest.fixture
def project():
    name = f"zz-up-{uuid.uuid4().hex[:6]}"
    folder = paths.projects_dir() / name
    folder.mkdir()
    yield name, folder
    shutil.rmtree(folder, ignore_errors=True)


def _post(name, files, headers=HEADERS):
    # The route reads `project` from the query string, not the form body.
    return client.post(URL, params={"project": name}, files=[("files", f) for f in files], headers=headers)


def _saved(folder: Path):
    return [p for p in folder.rglob("*") if p.is_file()]


def _check_invariants(folder: Path):
    inputs = (folder / "inputs").resolve()
    for p in _saved(folder):
        assert inputs in p.resolve().parents, f"file outside inputs/: {p}"
        assert p.stem.lower() not in RESERVED, f"reserved name saved: {p.name}"
        assert not p.name.endswith((" ", ".")), f"unsafe trailing char: {p.name!r}"
        assert p.suffix.lower() not in BLOCKED_EXT, f"blocked type saved: {p.name}"
    for stray in folder.parent.glob("evil*"):
        pytest.fail(f"traversal wrote outside the project: {stray}")


@pytest.mark.parametrize(
    "filename",
    ["..\\..\\evil.txt", "../../evil.txt", "C:\\evil.txt", "/etc/passwd", "CON", "NUL.txt", "aux.pdf", "com1.txt",
     "evil.txt.", "evil.txt ", ("a" * 300) + ".txt", ".env", "x.exe", "x.ps1", "x.bat", "x.lnk", "x.vbs"],
)
def test_hostile_names_never_escape(project, filename):
    name, folder = project
    response = _post(name, [(filename, b"data", "application/octet-stream")])
    assert response.status_code < 500, response.text
    _check_invariants(folder)


def test_blocked_types_rejected(project):
    name, folder = project
    response = _post(name, [("setup.exe", b"MZ", "application/octet-stream")])
    assert 400 <= response.status_code < 500
    assert not _saved(folder)


def test_too_many_files_rolls_back(project):
    name, folder = project
    files = [(f"f{i}.txt", b"x", "text/plain") for i in range(11)]
    response = _post(name, files)
    assert 400 <= response.status_code < 500
    assert not _saved(folder), "a rejected batch must leave nothing behind"


def test_oversize_file_rolls_back(project):
    name, folder = project
    big = b"0" * (25 * 1024 * 1024 + 1)
    response = _post(name, [("ok.txt", b"fine", "text/plain"), ("big.bin", big, "application/octet-stream")])
    assert 400 <= response.status_code < 500
    assert not _saved(folder), "partial files must be removed"


def test_duplicate_names_are_deduplicated(project):
    name, folder = project
    response = _post(name, [("a.txt", b"1", "text/plain"), ("a.txt", b"2", "text/plain")])
    assert response.status_code == 200, response.text
    assert len([p for p in _saved(folder) if p.suffix == ".txt"]) == 2
    _check_invariants(folder)


def test_docx_text_is_extracted(project):
    docx = pytest.importorskip("docx")
    name, folder = project
    document = docx.Document()
    document.add_paragraph("hello extraction world")
    buffer = io.BytesIO()
    document.save(buffer)
    response = _post(name, [("note.docx", buffer.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")])
    assert response.status_code == 200, response.text
    texts = [p.read_text(encoding="utf-8", errors="ignore") for p in _saved(folder) if p.suffix == ".txt"]
    assert any("hello extraction world" in t for t in texts)


def test_upload_requires_token(project):
    name, _ = project
    no_token = {k: v for k, v in HEADERS.items() if k != "X-API-TOKEN"}
    assert _post(name, [("a.txt", b"x", "text/plain")], headers=no_token).status_code == 401


@pytest.mark.parametrize("bad_project", ["../x", "does-not-exist", "a/b", ""])
def test_bad_project_names_are_client_errors(bad_project):
    response = _post(bad_project, [("a.txt", b"x", "text/plain")])
    assert 400 <= response.status_code < 500, response.text


def test_unrestricted_needs_confirmation(project):
    name, _ = project
    response = client.post(TASK_URL, json={"prompt": "x", "project": name, "autonomy": "unrestricted"}, headers=HEADERS)
    assert response.status_code == 400, response.text


def test_invalid_autonomy_is_a_client_error(project):
    name, _ = project
    response = client.post(TASK_URL, json={"prompt": "x", "project": name, "autonomy": "banana"}, headers=HEADERS)
    assert 400 <= response.status_code < 500, response.text

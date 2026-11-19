"""M6 upload tests: sanitising, limits, executable rules, rollback, route."""
import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.agent import paths, uploads
from app.agent.uploads import save_upload, _sanitise


class FakeUpload:
    def __init__(self, filename: str, data: bytes):
        self.filename = filename
        self.file = io.BytesIO(data)


@pytest.fixture
def ws(tmp_path: Path, monkeypatch) -> Path:
    root = tmp_path / "ws"
    (root / "projects" / "demo").mkdir(parents=True)
    (root / "CLAUDE.md").write_text("rules")
    monkeypatch.setattr(paths, "PROJECT_ROOT", root)
    return root


def inputs_of(ws: Path) -> set[str]:
    d = ws / "projects" / "demo" / "inputs"
    return {p.name for p in d.iterdir()} if d.exists() else set()


def test_sanitise_strips_directories_and_unsafe_chars():
    assert _sanitise("../../evil name?.txt", False) == "evil name.txt"
    assert _sanitise("a<b>c.txt", False) == "a_b_c.txt"
    assert _sanitise("C:\\temp\\report.pdf", False) == "report.pdf"
    assert _sanitise(".env", False) == "env"  # no hidden files


def test_sanitise_blocks_reserved_names():
    assert _sanitise("CON.txt", False).startswith("_CON")


def test_sanitise_truncates_long_names_keeping_extension():
    out = _sanitise("a" * 300 + ".csv", False)
    assert len(out) <= uploads.MAX_NAME_LEN
    assert out.endswith(".csv")


def test_sanitise_rejects_empty_name():
    with pytest.raises(ValueError):
        _sanitise("...", False)


@pytest.mark.parametrize("name", ["setup.exe", "tool.msi", "run.ps1", "x.BAT"])
def test_executables_blocked_unless_allowed(name):
    with pytest.raises(ValueError):
        _sanitise(name, False)
    assert _sanitise(name, True)  # allowed in unrestricted


def test_save_writes_file_and_returns_metadata(ws):
    out = save_upload("demo", [FakeUpload("notes.txt", b"hello")])
    assert out == [{"name": "notes.txt", "path": "inputs/notes.txt",
                    "size": 5, "text_path": None}]
    assert (ws / "projects" / "demo" / "inputs" / "notes.txt").read_bytes() == b"hello"


def test_duplicate_names_are_deduplicated(ws):
    out = save_upload("demo", [FakeUpload("a.txt", b"1"), FakeUpload("a.txt", b"2")])
    assert [f["name"] for f in out] == ["a.txt", "a_2.txt"]


def test_file_count_limit(ws, monkeypatch):
    monkeypatch.setattr(uploads, "MAX_FILES", 2)
    files = [FakeUpload(f"f{i}.txt", b"x") for i in range(3)]
    with pytest.raises(ValueError, match="too many"):
        save_upload("demo", files)
    assert inputs_of(ws) == set()


def test_size_limit_removes_partial_file(ws, monkeypatch):
    monkeypatch.setattr(uploads, "MAX_BYTES", 10)
    with pytest.raises(ValueError, match="limit"):
        save_upload("demo", [FakeUpload("big.bin", b"x" * 50)])
    assert "big.bin" not in inputs_of(ws)


def test_rejected_second_file_rolls_back_first(ws):
    files = [FakeUpload("ok.txt", b"fine"), FakeUpload("bad.exe", b"MZ")]
    with pytest.raises(ValueError, match="executable"):
        save_upload("demo", files, allow_executables=False)
    assert inputs_of(ws) == set()


def test_exe_saved_when_executables_allowed(ws):
    out = save_upload("demo", [FakeUpload("tool.exe", b"MZ")], allow_executables=True)
    assert out[0]["name"] == "tool.exe"


def test_pdf_without_valid_content_is_saved_without_text(ws):
    out = save_upload("demo", [FakeUpload("broken.pdf", b"not a pdf")])
    assert out[0]["text_path"] is None
    assert "broken.pdf" in inputs_of(ws)


def test_docx_text_is_extracted(ws):
    docx = pytest.importorskip("docx")
    doc = docx.Document()
    doc.add_paragraph("hello docx")
    buf = io.BytesIO()
    doc.save(buf)
    out = save_upload("demo", [FakeUpload("memo.docx", buf.getvalue())])
    assert out[0]["text_path"] == "memo.docx.txt"
    text = (ws / "projects" / "demo" / "inputs" / "memo.docx.txt").read_text(encoding="utf-8")
    assert "hello docx" in text


def test_unknown_project_is_rejected(ws):
    with pytest.raises(ValueError):
        save_upload("nope", [FakeUpload("a.txt", b"1")])


# --- route -----------------------------------------------------------------

HEADERS_BASE = {"Origin": "http://localhost:5173", "Host": "localhost:5173"}


def _client():
    from app.main import app
    from app.security import API_TOKEN
    return TestClient(app), {**HEADERS_BASE, "X-API-TOKEN": API_TOKEN}


def test_route_rejects_executable_in_ask_mode(ws):
    client, headers = _client()
    r = client.post(
        "/api/v1/coding-agent/upload?project=demo&autonomy=ask",
        files={"files": ("setup.exe", b"MZ", "application/octet-stream")},
        headers=headers,
    )
    assert r.status_code == 400
    assert "executable" in r.json()["detail"]


def test_route_unrestricted_needs_confirm(ws):
    client, headers = _client()
    r = client.post(
        "/api/v1/coding-agent/upload?project=demo&autonomy=unrestricted",
        files={"files": ("a.txt", b"x", "text/plain")},
        headers=headers,
    )
    assert r.status_code == 400
    assert "confirm_unrestricted" in r.json()["detail"]


def test_route_unrestricted_with_confirm_allows_executable(ws):
    client, headers = _client()
    r = client.post(
        "/api/v1/coding-agent/upload?project=demo&autonomy=unrestricted"
        "&confirm_unrestricted=true",
        files={"files": ("tool.exe", b"MZ", "application/octet-stream")},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    assert r.json()["files"][0]["name"] == "tool.exe"


def test_route_bad_project_is_400_not_500(ws):
    client, headers = _client()
    r = client.post(
        "/api/v1/coding-agent/upload?project=missing",
        files={"files": ("a.txt", b"x", "text/plain")},
        headers=headers,
    )
    assert r.status_code == 400


def test_route_invalid_autonomy_is_400(ws):
    client, headers = _client()
    r = client.post(
        "/api/v1/coding-agent/upload?project=demo&autonomy=bogus",
        files={"files": ("a.txt", b"x", "text/plain")},
        headers=headers,
    )
    assert r.status_code == 400

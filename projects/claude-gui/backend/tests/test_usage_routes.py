"""Usage routes: dashboard, Jarvis unload, Claude Code launch, settings status.

Every external source (Ollama, gateway, CLI probe, console launch, metrics) is patched,
so these tests never touch the network, the real `claude` binary or a real console.
"""
import json
import time
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.agent import paths
from app.main import app
from app.routes import usage as usage_routes
from app.security import API_TOKEN
from app.services.ollama_client import OllamaError, ollama_client
from app.usage import auth_probe, claude_status, db, gateway, system
from app.usage import ollama as usage_ollama

client = TestClient(app)
ORIGIN = "http://localhost:5173"
HOST = "localhost:5173"


def _auth(**extra):
    headers = {"Origin": ORIGIN, "Host": HOST, "X-API-TOKEN": API_TOKEN}
    headers.update(extra)
    return headers


PRO = {"installed": True, "logged_in": True}
PRO_SESSIONS = {"count": 2, "est_api_value_usd": 1.25, "lines_added": 10, "lines_removed": 3, "recent": []}


@pytest.fixture
def healthy(monkeypatch, tmp_path):
    """Every dashboard source returns a fixed, harmless value."""
    monkeypatch.setattr(claude_status, "read_all", lambda since=0.0, **_: {"pro": PRO, "pro_sessions": PRO_SESSIONS, "free_sessions": {}})
    monkeypatch.setattr(gateway, "gateway_status", lambda settings=None: {"url": "http://127.0.0.1:31415", "reachable": True, "analytics": None})
    monkeypatch.setattr(usage_ollama, "loaded_models", lambda base_url=None, client=None: [{"name": "qwen", "size_vram_mb": 900, "expires_at": None}])
    monkeypatch.setattr(usage_routes.metrics, "collect",
                        lambda: SimpleNamespace(model_dump=lambda: {"cpu_percent": 12.0, "memory_percent": 40.0}))
    monkeypatch.setattr(system, "host_extras", lambda: {"disk": {"percent": 50}, "gpu_temperature_c": 60})
    return tmp_path


# ------------------------------------------------------------------
# Dashboard
# ------------------------------------------------------------------

def test_dashboard_200_with_seeded_history(healthy):
    db.record_agent_run({"task_id": "t1", "started_at": time.time(), "status": "done", "output_tokens": 5})
    r = client.get("/api/v1/dashboard?range=7d", headers=_auth())
    assert r.status_code == 200
    body = r.json()
    assert body["range"] == "7d"
    assert body["claude_pro"] == PRO
    assert body["pro_sessions"] == PRO_SESSIONS
    assert body["freellmapi"]["reachable"] is True
    assert body["jarvis"]["loaded_models"][0]["name"] == "qwen"
    assert body["pc"]["cpu_percent"] == 12.0
    assert body["recent_runs"][0]["task_id"] == "t1"
    assert len(body["spend"]["agent_output_tokens_per_day"]) == 7
    assert body["spend"]["agent_output_tokens_per_day"][-1]["value"] == 5


def test_dashboard_default_range_is_today(healthy):
    r = client.get("/api/v1/dashboard", headers=_auth())
    assert r.status_code == 200
    assert r.json()["range"] == "today"


@pytest.mark.parametrize("bad", ["1y", "", "7D", "all"])
def test_dashboard_bad_range_is_422(healthy, bad):
    r = client.get(f"/api/v1/dashboard?range={bad}", headers=_auth())
    assert r.status_code == 422


def test_dashboard_broken_parts_return_error_dicts_not_500(healthy, monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("secret path C:\\Users\\x")

    monkeypatch.setattr(claude_status, "read_all", boom)
    monkeypatch.setattr(gateway, "gateway_status", boom)
    monkeypatch.setattr(usage_ollama, "loaded_models", boom)
    monkeypatch.setattr(usage_routes.metrics, "collect", boom)
    r = client.get("/api/v1/dashboard", headers=_auth())
    assert r.status_code == 200
    body = r.json()
    assert body["claude_pro"] == {"error": "RuntimeError"}
    assert body["freellmapi"] == {"error": "RuntimeError"}
    assert body["jarvis"]["loaded_models"] == {"error": "RuntimeError"}
    assert body["pc"] == {"error": "RuntimeError"}
    # Only the class name reaches the browser, never the message (which may hold paths).
    assert "secret" not in r.text
    assert body["spend"]["agent_output_tokens_per_day"] is not None  # other parts still work


def test_dashboard_requires_token(healthy):
    r = client.get("/api/v1/dashboard", headers={"Origin": ORIGIN, "Host": HOST})
    assert r.status_code in (401, 403)


# ------------------------------------------------------------------
# Jarvis unload
# ------------------------------------------------------------------

def test_unload_200(monkeypatch):
    monkeypatch.setattr(usage_ollama, "unload", lambda model, base_url=None, client=None: True)
    r = client.post("/api/v1/jarvis/unload", headers=_auth(), json={"model": "qwen"})
    assert r.status_code == 200
    assert r.json() == {"status": "unloaded", "model": "qwen"}


def test_unload_400_on_value_error(monkeypatch):
    def bad(model, base_url=None, client=None):
        raise ValueError("bad model name")

    monkeypatch.setattr(usage_ollama, "unload", bad)
    r = client.post("/api/v1/jarvis/unload", headers=_auth(), json={"model": "qwen"})
    assert r.status_code == 400


def test_unload_503_when_ollama_down(monkeypatch):
    def down(model, base_url=None, client=None):
        raise usage_ollama.OllamaUnavailable("down")

    monkeypatch.setattr(usage_ollama, "unload", down)
    r = client.post("/api/v1/jarvis/unload", headers=_auth(), json={"model": "qwen"})
    assert r.status_code == 503


@pytest.mark.parametrize("body", [{"model": ""}, {"model": "x" * 81}, {}])
def test_unload_rejects_bad_body_422(body):
    r = client.post("/api/v1/jarvis/unload", headers=_auth(), json=body)
    assert r.status_code == 422


# ------------------------------------------------------------------
# Launch Claude Code
# ------------------------------------------------------------------

@pytest.fixture
def ws(tmp_path, monkeypatch):
    root = tmp_path / "ws"
    (root / "projects" / "demo").mkdir(parents=True)
    monkeypatch.setattr(paths, "PROJECT_ROOT", root)
    monkeypatch.setattr(usage_routes, "_is_windows", lambda: True)
    calls = []
    monkeypatch.setattr(usage_routes.subprocess, "Popen", lambda args, **kw: calls.append((args, kw)))
    return root, calls


def test_launch_pro_popen_args(ws):
    root, calls = ws
    r = client.post("/api/v1/launch/claude-code", headers=_auth(), json={"project": "demo", "account": "pro"})
    assert r.status_code == 200
    assert r.json() == {"status": "launched", "project": "demo", "account": "pro"}
    assert len(calls) == 1
    args, kwargs = calls[0]
    assert args == ["cmd.exe", "/c", "start", "", "/D", str(root / "projects" / "demo"),
                    "cmd.exe", "/k", "claude-pro"]
    assert kwargs == {}  # no shell=True, no extra flags


def test_launch_free_uses_plain_claude(ws):
    _, calls = ws
    r = client.post("/api/v1/launch/claude-code", headers=_auth(), json={"project": "demo", "account": "free"})
    assert r.status_code == 200
    assert calls[0][0][-1] == "claude"


def test_launch_501_off_windows(ws, monkeypatch):
    _, calls = ws
    monkeypatch.setattr(usage_routes, "_is_windows", lambda: False)
    r = client.post("/api/v1/launch/claude-code", headers=_auth(), json={"project": "demo", "account": "pro"})
    assert r.status_code == 501
    assert calls == []


def test_launch_404_unknown_project(ws):
    _, calls = ws
    r = client.post("/api/v1/launch/claude-code", headers=_auth(), json={"project": "nope", "account": "pro"})
    assert r.status_code == 404
    assert calls == []


@pytest.mark.parametrize("bad", ["../escape", "a/b", ""])
def test_launch_rejects_traversal_names(ws, bad):
    _, calls = ws
    r = client.post("/api/v1/launch/claude-code", headers=_auth(), json={"project": bad, "account": "pro"})
    assert r.status_code in (404, 422)
    assert calls == []


def test_launch_422_bad_account(ws):
    _, calls = ws
    r = client.post("/api/v1/launch/claude-code", headers=_auth(), json={"project": "demo", "account": "team"})
    assert r.status_code == 422
    assert calls == []


# ------------------------------------------------------------------
# Settings status
# ------------------------------------------------------------------

@pytest.fixture
def status_sources(monkeypatch, tmp_path):
    seen_envs = []

    def fake_check(profile, extra_env=None):
        seen_envs.append((profile, extra_env))
        return {"profile": profile, "status": "ok", "authMethod": "claude.ai",
                "configDirectory": "C:\\Users\\Admin\\.claude-pro", "exit_code": 0, "blocked": False}

    monkeypatch.setattr(auth_probe, "check", fake_check)
    monkeypatch.setattr(claude_status, "default_data_dir", lambda: tmp_path)
    (tmp_path / "claude_status.json").write_text(json.dumps({"updated_at": 1700000000.5}), encoding="utf-8")

    async def models():
        return [{"name": "qwen2.5"}, {"name": "llama3"}]

    monkeypatch.setattr(ollama_client, "list_models", models)
    return seen_envs


def test_settings_status_projection(status_sources):
    r = client.get("/api/v1/settings/status", headers=_auth())
    assert r.status_code == 200
    body = r.json()
    assert "configDirectory" not in r.text  # account paths never reach the browser
    assert body["pro"] == {"profile": "pro", "status": "ok", "reason": None,
                           "authMethod": "claude.ai", "exit_code": 0, "blocked": False}
    assert body["free"]["profile"] == "free"
    assert body["bridge"] == {"installed": True, "updated_at": 1700000000.5}
    assert body["ollama_models"] == ["qwen2.5", "llama3"]
    assert body["ollama_error"] is None


def test_settings_status_free_gets_gateway_env(status_sources, monkeypatch):
    monkeypatch.setattr(usage_routes, "gateway_env", lambda: {"ANTHROPIC_BASE_URL": "http://127.0.0.1:31415"})
    client.get("/api/v1/settings/status", headers=_auth())
    profiles = {p: env for p, env in status_sources}
    assert profiles["free"] == {"ANTHROPIC_BASE_URL": "http://127.0.0.1:31415"}
    assert profiles["pro"] is None


def test_settings_status_ollama_down_is_reported_not_500(status_sources, monkeypatch):
    async def down():
        raise OllamaError("down")

    monkeypatch.setattr(ollama_client, "list_models", down)
    r = client.get("/api/v1/settings/status", headers=_auth())
    assert r.status_code == 200
    assert r.json()["ollama_models"] == []
    assert r.json()["ollama_error"] == "unreachable"


def test_settings_status_bridge_missing(status_sources, monkeypatch, tmp_path):
    monkeypatch.setattr(claude_status, "default_data_dir", lambda: tmp_path / "none")
    r = client.get("/api/v1/settings/status", headers=_auth())
    assert r.json()["bridge"] == {"installed": False, "updated_at": None}

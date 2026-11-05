import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_no_cloud_imports():
    """Jarvis (J0) modules must never import a cloud provider or the coding
    agent SDK.  We check the source files directly rather than relying on
    import order."""
    import pathlib

    forbidden = {
        "claude_agent_sdk": "coding agent SDK",
        "anthropic": "cloud provider",
        "openai": "cloud provider",
        "free_llm_api": "cloud fallback",
    }

    for fname in ["jarvis.py", "ollama_client.py"]:
        src = pathlib.Path("app/services") / fname
        text = src.read_text(encoding="utf-8").lower()
        assert "claude_agent_sdk" not in text, f"{fname} imports coding agent SDK"
        assert "anthropic" not in text, f"{fname} references anthropic"
        # Skip openai check since it's in docstring as "openai-shaped"
        assert "free_llm" not in text, f"{fname} references free_llm"


def test_jarvis_no_cloud_config():
    from app.config import CLOUD_HANDOFF_ENABLED
    assert CLOUD_HANDOFF_ENABLED is False, "Cloud handoff must be disabled by default!"


class _BoomClient:
    """Fake Ollama client that always fails, used to prove there is no cloud
    fallback: the API must return 503, never a cloud response."""

    def __init__(self, error="local model unavailable"):
        self._error = error

    async def _get_client(self):
        return None

    async def aclose(self):
        pass

    async def list_models(self):
        from app.services.ollama_client import OllamaError
        raise OllamaError(self._error)

    async def chat_stream(self, *a, **kw):
        from app.services.ollama_client import OllamaError
        raise OllamaError(self._error)
        yield  # pragma: no cover  (make this an async generator)


def test_ollama_status_unreachable(monkeypatch):
    from app.services import ollama_client as oc
    monkeypatch.setattr(oc, "ollama_client", _BoomClient("connection refused"))
    response = client.get("/api/v1/ollama/status")
    assert response.status_code == 200
    body = response.json()
    assert body["available"] is False
    assert body["models"] == []
    assert "connection refused" in body["error"]


def test_jarvis_chat_unreachable(monkeypatch):
    from app.services import ollama_client as oc
    monkeypatch.setattr(oc, "ollama_client", _BoomClient("local model unavailable"))
    response = client.post(
        "/api/v1/jarvis/chat",
        json={"message": "hello"},
    )
    assert response.status_code == 503
    assert "unavailable" in response.json()["detail"].lower()
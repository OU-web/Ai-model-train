import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.security import API_TOKEN

client = TestClient(app)

ORIGIN = "http://localhost:5173"
HOST = "localhost:5173"


def _auth(extra=None):
    headers = {"Origin": ORIGIN, "Host": HOST, "X-API-TOKEN": API_TOKEN}
    if extra:
        headers.update(extra)
    return headers


def test_health():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_no_cloud_imports():
    """Jarvis (J0) modules must never import a cloud provider or the coding
    agent SDK.  We parse the AST of each module and inspect only its real
    import statements, so a forbidden name mentioned in a docstring or string
    does not trigger a false positive.

    Forbidden modules are matched by prefix, so ``from claude_agent_sdk.types
    import X`` and ``from app.agent.runner import Y`` are both caught.
    """
    import ast
    import pathlib

    # Modules that must stay cloud-free and agent-free.
    import sys
    base = pathlib.Path(sys.modules[__name__].__file__).parent.parent
    modules = [
        base / "app/routes/jarvis.py",
        base / "app/services/jarvis.py",
        base / "app/services/ollama_client.py",
    ]

    forbidden = [
        "claude_agent_sdk",
        "anthropic",
        "openai",
        "free_llm_api",
        "app.agent",
    ]

    for path in modules:
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        imported: set[str] = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    imported.add(alias.name)
            elif isinstance(node, ast.ImportFrom):
                if node.module:
                    imported.add(node.module)
        for name in forbidden:
            for actual in imported:
                assert not (
                    actual == name or actual.startswith(name + ".")
                ), f"{path.name} imports forbidden module {actual!r}"

        # No gateway URL / port may be hardcoded in the source.
        text = path.read_text(encoding="utf-8").lower()
        assert "11434" not in text, f"{path.name} hardcodes an Ollama port"
        assert "api.openai.com" not in text, f"{path.name} references a cloud URL"
        assert "api.anthropic.com" not in text, f"{path.name} references a cloud URL"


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
    from app.security import API_TOKEN

    monkeypatch.setattr(oc, "ollama_client", _BoomClient("connection refused"))
    response = client.get(
        "/api/v1/ollama/status",
        headers={"Origin": "http://localhost:5173", "Host": HOST, "X-API-TOKEN": API_TOKEN},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["available"] is False
    assert body["models"] == []
    assert "connection refused" in body["error"]


def test_jarvis_chat_unreachable(monkeypatch):
    from app.services import ollama_client as oc
    from app.security import API_TOKEN

    monkeypatch.setattr(oc, "ollama_client", _BoomClient("local model unavailable"))
    response = client.post(
        "/api/v1/jarvis/chat",
        json={"message": "hello"},
        headers={"Origin": "http://localhost:5173", "Host": HOST, "X-API-TOKEN": API_TOKEN},
    )
    assert response.status_code == 503
    assert "unavailable" in response.json()["detail"].lower()


def test_settings_masked_secrets(monkeypatch):
    """Settings route must never expose unmasked secrets, even when a secret
    is present in the process environment."""
    monkeypatch.setenv("ANTHROPIC_AUTH_TOKEN", "freellmapi-TESTSECRET123")
    response = client.get("/api/v1/settings", headers=_auth())
    assert response.status_code == 200
    text = response.text.lower()
    assert "api_token" not in text
    assert "secret" not in text
    assert "password" not in text
    assert "testsecret123" not in text


def test_metrics_no_gpu(monkeypatch):
    """Metrics route must run cleanly even when pynvml / psutil are absent or fail."""
    from app.services import metrics as m

    monkeypatch.setattr(m, "_pynvml", False)
    monkeypatch.setattr(m, "_load_pynvml", lambda: None)

    response = client.get("/api/v1/system", headers=_auth())
    assert response.status_code == 200
    body = response.json()
    assert body["gpu_name"] is None
    assert body["gpu_memory_percent"] is None
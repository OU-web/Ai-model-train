"""Ollama VRAM helpers and the Resolve watcher. HTTP is mocked; no real Ollama or Resolve."""
import json

import httpx
import pytest

from app.usage import ollama

BASE = "http://127.0.0.1:11434"


def _client(handler):
    return httpx.Client(base_url=BASE, transport=httpx.MockTransport(handler))


def test_loaded_models_parses_ps():
    def handler(request):
        assert request.method == "GET" and request.url.path == "/api/ps"
        return httpx.Response(200, json={"models": [
            {"name": "qwen3:8b", "size_vram": 5 * 1024 * 1024 * 1024, "expires_at": "2026-11-19T10:00:00Z"},
            {"name": "bad", "size_vram": "x"},
            "not-a-dict",
        ]})
    models = ollama.loaded_models(client=_client(handler))
    assert models[0] == {"name": "qwen3:8b", "size_vram_mb": 5120, "expires_at": "2026-11-19T10:00:00Z"}
    assert models[1] == {"name": "bad", "size_vram_mb": None, "expires_at": None}
    assert len(models) == 2


def test_loaded_models_empty_when_no_models():
    client = _client(lambda r: httpx.Response(200, json={"models": []}))
    assert ollama.loaded_models(client=client) == []


def test_loaded_models_raises_on_http_error():
    client = _client(lambda r: httpx.Response(500))
    with pytest.raises(ollama.OllamaUnavailable):
        ollama.loaded_models(client=client)


def test_loaded_models_raises_when_unreachable():
    def handler(request):
        raise httpx.ConnectError("refused", request=request)
    with pytest.raises(ollama.OllamaUnavailable):
        ollama.loaded_models(client=_client(handler))


def test_unload_posts_keep_alive_zero_without_prompt():
    seen = {}

    def handler(request):
        seen["path"] = request.url.path
        seen["body"] = json.loads(request.content)
        return httpx.Response(200, json={"done": True})
    assert ollama.unload("qwen3:8b", client=_client(handler)) is True
    assert seen["path"] == "/api/generate"
    assert seen["body"] == {"model": "qwen3:8b", "keep_alive": 0}


def test_unload_false_on_non_200():
    assert ollama.unload("qwen3:8b", client=_client(lambda r: httpx.Response(404))) is False


@pytest.mark.parametrize("bad", ["", "x" * 81])
def test_unload_rejects_bad_name(bad):
    with pytest.raises(ValueError):
        ollama.unload(bad, client=_client(lambda r: httpx.Response(200)))


def test_resolve_running_matches_case_insensitive():
    assert ollama.resolve_running(lambda: ["explorer.exe", "Resolve.exe"]) is True
    assert ollama.resolve_running(lambda: ["explorer.exe", "resolve.exe.bak"]) is False


def test_resolve_running_false_when_scan_fails():
    def boom():
        raise RuntimeError("no process access")
    assert ollama.resolve_running(boom) is False


class _Fake:
    """Scripted Resolve state plus a recorder for unload calls."""

    def __init__(self, resolve_up, models):
        self.resolve_up = resolve_up
        self.models = models
        self.unloads = []
        self.ps_fail = False

    def names(self):
        return ["Resolve.exe", "x"] if self.resolve_up else ["x"]

    def handler(self, request):
        if request.url.path == "/api/ps":
            if self.ps_fail:
                return httpx.Response(503)
            return httpx.Response(200, json={"models": [{"name": m} for m in self.models]})
        body = json.loads(request.content)
        self.unloads.append(body["model"])
        return httpx.Response(200, json={"done": True})


@pytest.fixture
def fake(monkeypatch):
    f = _Fake(resolve_up=False, models=["qwen3:8b", "llama3:8b"])
    # Route the watcher's own HTTP calls through the mock transport.
    real_client = httpx.Client

    def make(*args, **kwargs):
        kwargs["transport"] = httpx.MockTransport(f.handler)
        return real_client(*args, **kwargs)
    monkeypatch.setattr(ollama.httpx, "Client", make)
    return f


def _watcher(fake, enabled=True):
    return ollama.ResolveWatcher(base_url=BASE, process_names=fake.names, enabled=lambda: enabled)


def test_watcher_idle_when_resolve_not_running(fake):
    w = _watcher(fake)
    assert w.tick() == []
    assert fake.unloads == []


def test_watcher_unloads_once_per_session(fake):
    fake.resolve_up = True
    w = _watcher(fake)
    assert w.tick() == ["qwen3:8b", "llama3:8b"]
    assert w.tick() == []  # same Resolve session: no second unload
    assert fake.unloads == ["qwen3:8b", "llama3:8b"]


def test_watcher_rearms_after_resolve_exits(fake):
    w = _watcher(fake)
    fake.resolve_up = True
    w.tick()
    fake.resolve_up = False
    w.tick()  # Resolve closed: rearm
    fake.resolve_up = True
    fake.models = ["qwen3:8b"]
    assert w.tick() == ["qwen3:8b"]


def test_watcher_does_nothing_when_disabled(fake):
    fake.resolve_up = True
    w = _watcher(fake, enabled=False)
    assert w.tick() == []
    assert fake.unloads == []


def test_watcher_does_not_retry_when_ollama_down(fake):
    fake.resolve_up = True
    fake.ps_fail = True
    w = _watcher(fake)
    assert w.tick() == []
    fake.ps_fail = False
    # Still marked as handled for this session, so no retry loop.
    assert w.tick() == []
    assert fake.unloads == []


def test_watcher_default_enabled_reads_settings(monkeypatch, fake):
    from app import settings_store
    fake.resolve_up = True
    monkeypatch.setattr(
        settings_store, "load_settings",
        lambda *a, **k: settings_store.AppSettings(
            jarvis=settings_store.JarvisSettings(free_vram_for_resolve=False)),
    )
    w = ollama.ResolveWatcher(base_url=BASE, process_names=fake.names)
    assert w.tick() == []

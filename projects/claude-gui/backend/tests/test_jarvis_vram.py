"""Tests for Jarvis VRAM-aware model selection."""
import pytest
from app.services.jarvis import get_vram_info, _model_size_estimate_mb, JarvisService


class TestModelSizeEstimate:
    def test_known_models(self):
        assert _model_size_estimate_mb("qwen2.5:1.5b") == 1100
        assert _model_size_estimate_mb("qwen3:8b") == 5500
        assert _model_size_estimate_mb("llama3.1:8b") == 4800
        assert _model_size_estimate_mb("phi3.5") == 2300

    def test_unknown_model(self):
        assert _model_size_estimate_mb("some-unknown-model") == -1

    def test_case_insensitive(self):
        assert _model_size_estimate_mb("QWEN2.5:1.5B") == 1100


class TestGetVramInfo:
    def test_returns_dict_or_none(self):
        result = get_vram_info()
        if result is not None:
            assert isinstance(result, dict)
            assert "total_mb" in result
            assert "free_mb" in result
            assert "used_mb" in result
            assert "name" in result
            assert result["total_mb"] > 0
            assert result["free_mb"] >= 0


@pytest.mark.asyncio
async def test_pick_model_falls_back_when_low_vram(monkeypatch):
    """When free VRAM < threshold, pick small model."""
    monkeypatch.setattr(
        "app.services.jarvis.get_vram_info",
        lambda: {"total_mb": 8000, "used_mb": 7000, "free_mb": 800, "name": "TestGPU"}
    )
    monkeypatch.setattr("app.services.jarvis.JARVIS_VRAM_THRESHOLD_MB", 4000)
    monkeypatch.setattr("app.services.jarvis.JARVIS_SMALL_MODEL", "qwen2.5:1.5b")
    svc = JarvisService()
    picked = await svc._pick_model("qwen3:8b")
    assert picked == "qwen2.5:1.5b"


@pytest.mark.asyncio
async def test_pick_model_keeps_large_when_enough_vram(monkeypatch):
    """When free VRAM > threshold, keep preferred model."""
    monkeypatch.setattr(
        "app.services.jarvis.get_vram_info",
        lambda: {"total_mb": 16000, "used_mb": 1000, "free_mb": 14000, "name": "TestGPU"}
    )
    monkeypatch.setattr("app.services.jarvis.JARVIS_VRAM_THRESHOLD_MB", 4000)
    svc = JarvisService()
    picked = await svc._pick_model("qwen3:8b")
    assert picked == "qwen3:8b"


@pytest.mark.asyncio
async def test_restart_clears_conversations():
    svc = JarvisService()
    # Create some conversations
    svc.get_or_create("conv1")
    svc.get_or_create("conv2")
    result = await svc.restart()
    assert result["ok"] is True
    assert result["cleared_conversations"] == 2

"""Tests for the Claude login probe and the Pro guard in the agent runner.

The autouse conftest fixture replaces ``auth_probe._run_cli`` so no test starts
the real ``claude`` binary. These tests restore the real function and fake
``subprocess.run`` instead.
"""
import json
import subprocess
import time
from pathlib import Path
from types import SimpleNamespace

import pytest

from app.agent import runner
from app.agent.autonomy import AutonomyMode
from app.usage import auth_probe

REAL_RUN_CLI = auth_probe._run_cli


@pytest.fixture
def real_probe(monkeypatch):
    monkeypatch.setattr(auth_probe, "_run_cli", REAL_RUN_CLI)
    monkeypatch.setattr(auth_probe.shutil, "which", lambda name: "C:/bin/claude.exe")
    return monkeypatch


def _fake_run(monkeypatch, *, stdout="", code=1, raises=None, calls=None):
    def fake(args, **kwargs):
        if calls is not None:
            calls.append((args, kwargs))
        if raises is not None:
            raise raises
        return subprocess.CompletedProcess(args, code, stdout=stdout, stderr="")

    monkeypatch.setattr(auth_probe.subprocess, "run", fake)


def _json(method):
    return json.dumps({"loggedIn": method != "none", "authMethod": method,
                       "configDirectory": "C:\\Users\\x\\.claude"})


@pytest.mark.parametrize("method", ["claude.ai", "oauth_token"])
def test_subscription_logins_block(real_probe, method):
    _fake_run(real_probe, stdout=_json(method), code=0)
    verdict = auth_probe.check("free")
    assert verdict["blocked"] is True
    assert verdict["authMethod"] == method


@pytest.mark.parametrize("method", ["third_party", "api_key"])
def test_gateway_and_logged_out_are_allowed(real_probe, method):
    _fake_run(real_probe, stdout=_json(method), code=1)  # claude exits 1 when logged out
    verdict = auth_probe.check("free")
    assert verdict["status"] == "ok"
    assert verdict["blocked"] is False
    assert verdict["exit_code"] == 1


@pytest.mark.parametrize("method", ["none", "None", "  "])
def test_not_logged_in_is_unknown_not_ok(real_probe, method):
    _fake_run(real_probe, stdout=_json(method), code=1)
    verdict = auth_probe.check("pro")
    assert verdict["status"] == "unknown"
    assert verdict["reason"] == "not_logged_in"
    assert verdict["authMethod"] is None
    assert verdict["blocked"] is False


def test_timeout_is_unknown_and_not_blocked(real_probe):
    _fake_run(real_probe, raises=subprocess.TimeoutExpired(["claude"], 10))
    verdict = auth_probe.check("pro")
    assert verdict["status"] == "unknown"
    assert verdict["reason"] == "probe_failed"
    assert verdict["blocked"] is False


def test_bad_json_is_unknown(real_probe):
    _fake_run(real_probe, stdout="not json at all", code=0)
    assert auth_probe.check("free")["status"] == "unknown"


def test_missing_binary_is_unknown(monkeypatch):
    monkeypatch.setattr(auth_probe, "_run_cli", REAL_RUN_CLI)
    monkeypatch.setattr(auth_probe.shutil, "which", lambda name: None)
    verdict = auth_probe.check("free")
    assert verdict == {"profile": "free", "status": "unknown", "reason": "probe_failed",
                       "authMethod": None,
                       "configDirectory": None, "exit_code": None, "blocked": False}


def test_exact_command_no_shell(real_probe):
    calls = []
    _fake_run(real_probe, stdout=_json("third_party"), code=0, calls=calls)
    auth_probe.check("free")
    args, kwargs = calls[0]
    assert args == ["C:/bin/claude.exe", "auth", "status"]
    assert kwargs["timeout"] == 10
    assert kwargs.get("shell", False) is False


def test_result_is_cached_per_profile(real_probe):
    calls = []
    _fake_run(real_probe, stdout=_json("third_party"), code=0, calls=calls)
    auth_probe.check("free")
    auth_probe.check("free")
    assert len(calls) == 1
    auth_probe.check("pro")
    assert len(calls) == 2


def test_cache_expires(real_probe, monkeypatch):
    calls = []
    _fake_run(real_probe, stdout=_json("third_party"), code=0, calls=calls)
    auth_probe.check("free")
    later = time.monotonic() + auth_probe.CACHE_TTL_S + 1
    monkeypatch.setattr(auth_probe.time, "monotonic", lambda: later)
    auth_probe.check("free")
    assert len(calls) == 2


def test_build_env_strips_anthropic_and_sets_profile(monkeypatch, tmp_path):
    monkeypatch.setenv("ANTHROPIC_AUTH_TOKEN", "should-not-leak")
    monkeypatch.setenv("CLAUDE_CONFIG_DIR", "/elsewhere")
    monkeypatch.setattr(auth_probe.Path, "home", classmethod(lambda cls: tmp_path))

    pro = auth_probe.build_env("pro")
    assert "ANTHROPIC_AUTH_TOKEN" not in pro
    assert pro["CLAUDE_CONFIG_DIR"] == str(tmp_path / ".claude-pro")

    free = auth_probe.build_env("free", {"ANTHROPIC_BASE_URL": "http://127.0.0.1:31415"})
    assert "CLAUDE_CONFIG_DIR" not in free
    assert free["ANTHROPIC_BASE_URL"] == "http://127.0.0.1:31415"
    assert "ANTHROPIC_AUTH_TOKEN" not in free


def test_unknown_profile_rejected():
    with pytest.raises(ValueError):
        auth_probe.build_env("enterprise")


class _State:
    task_id = "t-guard"
    created = 0.0
    status = "running"
    error = None
    checkpoint = None

    def __init__(self):
        self.created = time.time()
        self.finished = None

    async def emit(self, *_a, **_k):
        return None

    async def finish(self, status, output="", error=None):
        self.finished = (status, error)


async def test_runner_refuses_when_subscription_login(monkeypatch):
    monkeypatch.setattr(auth_probe, "_run_cli", lambda env: (0, _json("claude.ai")))
    auth_probe.clear_cache()
    state = _State()
    r = runner.AgentRunner()
    await r._run(state, "do it", Path("projects/demo"), 5, AutonomyMode.ASK, False, None)
    assert state.finished[0] == "failed"
    assert auth_probe.GUARD_MESSAGE in state.finished[1]


def test_guard_message_is_verbatim():
    assert auth_probe.GUARD_MESSAGE == (
        "The GUI agent would use your Claude Pro login. It stays on FreeLLMAPI on purpose; "
        "check that plain claude still points at FreeLLMAPI."
    )


def test_pro_probe_env_drops_gateway_vars_and_points_at_pro_folder(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_BASE_URL", "http://127.0.0.1:9999")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "freellmapi-test")
    monkeypatch.setenv("CLAUDE_CONFIG_DIR", "C:/somewhere-else")
    monkeypatch.setenv("KEEP_ME", "1")
    env = auth_probe.build_env("pro", {"ANTHROPIC_BASE_URL": "must-not-appear"})
    assert not any(k.startswith("ANTHROPIC_") for k in env)
    assert env["CLAUDE_CONFIG_DIR"] == str(auth_probe.pro_config_dir())
    assert env["KEEP_ME"] == "1"


def test_free_probe_env_uses_only_the_gateway_values_passed_in(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "should-be-dropped")
    env = auth_probe.build_env("free", {"ANTHROPIC_BASE_URL": "http://127.0.0.1:8080"})
    assert env["ANTHROPIC_BASE_URL"] == "http://127.0.0.1:8080"
    assert "ANTHROPIC_API_KEY" not in env


def test_gateway_env_returns_only_set_gateway_keys(monkeypatch):
    for key in runner._ENV_KEYS:
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setenv("ANTHROPIC_BASE_URL", "http://127.0.0.1:8080")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "")  # empty counts as unset
    monkeypatch.setenv("UNRELATED_SECRET", "nope")
    assert runner.gateway_env() == {"ANTHROPIC_BASE_URL": "http://127.0.0.1:8080"}

"""tools/statusline_bridge.py: the Claude Code status line command that feeds the dashboard."""
from __future__ import annotations

import importlib.util
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import pytest

BRIDGE = Path(__file__).resolve().parents[2] / "tools" / "statusline_bridge.py"


def _load_module():
    spec = importlib.util.spec_from_file_location("statusline_bridge", BRIDGE)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


bridge = _load_module()


def _sample(now: float, **overrides) -> dict:
    """Shape taken from the documented status line input (code.claude.com/docs/en/statusline)."""
    data = {
        "session_id": "abc123",
        "session_name": "m7 dashboard",
        "version": "2.1.300",
        "model": {"id": "claude-sonnet-5-5", "display_name": "Sonnet 5.5"},
        "cwd": "D:\\AI model\\claude-workspace",
        "workspace": {"current_dir": "D:\\AI model\\claude-workspace",
                      "project_dir": "D:\\AI model\\claude-workspace\\projects\\claude-gui"},
        "cost": {"total_cost_usd": 0.84, "total_duration_ms": 1440000,
                 "total_api_duration_ms": 300000, "total_lines_added": 96, "total_lines_removed": 12},
        "context_window": {"used_percentage": 34.4},
        "rate_limits": {
            "five_hour": {"used_percentage": 23.5, "resets_at": int(now + 3 * 3600)},
            "seven_day": {"used_percentage": 41.2, "resets_at": int(now + 4 * 86400)},
        },
    }
    data.update(overrides)
    return data


def _run(stdin: str, data_dir: Path, config_dir: str | None = None,
         profile_arg: str | None = "pro") -> subprocess.CompletedProcess:
    env = {k: v for k, v in os.environ.items() if k != "CLAUDE_CONFIG_DIR"}
    env["CLAUDE_GUI_DATA_DIR"] = str(data_dir)
    if config_dir is not None:
        env["CLAUDE_CONFIG_DIR"] = config_dir
    cmd = [sys.executable, str(BRIDGE)] + ([profile_arg] if profile_arg else [])
    return subprocess.run(cmd, input=stdin, capture_output=True, text=True, env=env, timeout=30)


def _read(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def test_end_to_end_pro_snapshot_and_line(tmp_path):
    now = time.time()
    proc = _run(json.dumps(_sample(now)), tmp_path)
    assert proc.returncode == 0
    line = proc.stdout.strip()
    assert line.startswith("Sonnet 5.5 | ctx 34% | 5h 24% (resets ")
    assert line.endswith("| week 41%")
    status = _read(tmp_path / "claude_status.json")
    assert status["schema"] == 1
    pro = status["pro"]
    assert pro["model"] == "Sonnet 5.5"
    assert pro["rate_limits"]["five_hour"]["used_percentage"] == 23.5
    assert pro["rate_limits"]["seven_day"]["resets_at"] == int(now + 4 * 86400)
    sessions = _read(tmp_path / "claude_sessions.json")
    rec = sessions["abc123"]
    assert rec["profile"] == "pro" and rec["est_cost_usd"] == 0.84 and rec["lines_added"] == 96
    assert rec["project_dir"].endswith("claude-gui")


def test_free_profile_never_touches_pro_snapshot(tmp_path):
    now = time.time()
    _run(json.dumps(_sample(now)), tmp_path)
    free_input = _sample(now, session_id="free1")
    free_input.pop("rate_limits")
    proc = _run(json.dumps(free_input), tmp_path, profile_arg="free")
    assert proc.returncode == 0
    status = _read(tmp_path / "claude_status.json")
    assert status["free"]["rate_limits"] == {}
    assert status["pro"]["rate_limits"]["five_hour"]["used_percentage"] == 23.5
    assert _read(tmp_path / "claude_sessions.json")["free1"]["profile"] == "free"


@pytest.mark.parametrize("config_dir,arg,expected", [
    (None, None, "free"),                                  # plain `claude` = FreeLLMAPI profile
    ("C:\\Users\\me\\.claude-pro", None, "pro"),           # claude-pro launcher, Windows path
    ("/home/me/.claude-pro/", None, "pro"),
    ("C:\\Users\\me\\.claude", None, "free"),
    ("C:\\Users\\me\\.claude", "pro", "pro"),              # explicit argument wins
    (None, "bogus", "free"),
])
def test_profile_detection(monkeypatch, config_dir, arg, expected):
    if config_dir is None:
        monkeypatch.delenv("CLAUDE_CONFIG_DIR", raising=False)
    else:
        monkeypatch.setenv("CLAUDE_CONFIG_DIR", config_dir)
    argv = ["statusline_bridge.py"] + ([arg] if arg else [])
    assert bridge._profile(argv) == expected


@pytest.mark.parametrize("stdin", ["", "not json", "[1, 2]", "null", '{"model": 5, "cost": "x"}'])
def test_bad_input_never_crashes(tmp_path, stdin):
    proc = _run(stdin, tmp_path)
    assert proc.returncode == 0
    assert proc.stdout.strip() == "Claude"
    assert proc.stderr == ""


def test_corrupt_existing_files_are_replaced(tmp_path):
    (tmp_path / "claude_status.json").write_text("{broken", encoding="utf-8")
    (tmp_path / "claude_sessions.json").write_text("[]", encoding="utf-8")
    proc = _run(json.dumps(_sample(time.time())), tmp_path)
    assert proc.returncode == 0
    assert _read(tmp_path / "claude_status.json")["pro"]["model"] == "Sonnet 5.5"
    assert "abc123" in _read(tmp_path / "claude_sessions.json")


def test_window_kept_when_omitted_and_hidden_once_reset(tmp_path):
    now = 1_800_000_000.0
    bridge.update(_sample(now), now, tmp_path, "pro")
    later = _sample(now + 60)
    later.pop("rate_limits")  # a new session before its first API response has no rate_limits
    line = bridge.update(later, now + 60, tmp_path, "pro")
    assert "5h 24%" in line and "week 41%" in line
    after_reset = now + 3 * 3600 + 5
    line = bridge.update(later, after_reset, tmp_path, "pro")
    assert "5h" not in line and "week 41%" in line


def test_output_is_ascii(tmp_path):
    now = time.time()
    data = _sample(now, model={"display_name": "Sonnet \u2728 5.5"})
    line = bridge.update(data, now, tmp_path, "pro")
    line.encode("ascii")  # raises if not ASCII


def test_sessions_are_pruned_and_capped(tmp_path, monkeypatch):
    now = 1_800_000_000.0
    old = {f"s{i}": {"profile": "pro", "last_seen": now - i} for i in range(600)}
    old["ancient"] = {"profile": "pro", "last_seen": now - 61 * 86400}
    (tmp_path / "claude_sessions.json").write_text(json.dumps(old), encoding="utf-8")
    bridge.update(_sample(now, session_id="newest"), now, tmp_path, "pro")
    sessions = _read(tmp_path / "claude_sessions.json")
    assert len(sessions) == bridge.MAX_SESSIONS
    assert "newest" in sessions and "ancient" not in sessions


def test_no_temp_files_left(tmp_path):
    bridge.update(_sample(time.time()), time.time(), tmp_path, "pro")
    leftovers = [p.name for p in tmp_path.iterdir() if p.suffix == ".tmp"]
    assert leftovers == []


def test_merge_limits_ignores_junk():
    merged = bridge.merge_limits({"five_hour": "x", "other": {}},
                                 {"five_hour": {"used_percentage": True}, "seven_day": None}, 1.0)
    assert merged == {}

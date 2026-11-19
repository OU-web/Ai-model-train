"""app/usage/claude_status.py: dashboard view of the status line snapshot."""
from __future__ import annotations

import json

import pytest

from app.usage import claude_status as cs

NOW = 1_800_000_000.0


@pytest.mark.parametrize("pct,expected", [
    (None, "unknown"), (0, "normal"), (69.9, "normal"), (70, "warning"),
    (89.9, "warning"), (90, "critical"), (100, "critical"),
])
def test_severity_thresholds(pct, expected):
    assert cs.severity(pct) == expected


def test_window_unknown_for_missing_or_junk():
    for win in (None, {}, {"used_percentage": "40"}, {"used_percentage": True}, "x"):
        assert cs.window_view(win, NOW)["state"] == "unknown"


def test_window_ok_with_countdown_and_clamp():
    view = cs.window_view({"used_percentage": 123.4, "resets_at": NOW + 600}, NOW)
    assert view == {"state": "ok", "used_pct": 100.0, "resets_at": NOW + 600,
                    "reset_in_s": 600, "severity": "critical"}


def test_window_after_reset_hides_old_percentage():
    view = cs.window_view({"used_percentage": 80, "resets_at": NOW - 1}, NOW)
    assert view["state"] == "reset" and view["used_pct"] is None


def test_profile_view_unavailable_without_data():
    view = cs.profile_view({}, "pro", NOW)
    assert view["available"] is False and view["five_hour"]["state"] == "unknown"


def test_profile_view_marks_stale_after_six_hours():
    snap = {"pro": {"updated_at": NOW - 7 * 3600, "model": "Sonnet 5.5",
                    "rate_limits": {"seven_day": {"used_percentage": 41, "resets_at": NOW + 86400}}}}
    view = cs.profile_view(snap, "pro", NOW)
    assert view["available"] and view["stale"]
    assert view["seven_day"]["used_pct"] == 41.0 and view["five_hour"]["state"] == "unknown"


def test_sessions_view_filters_and_sums():
    sessions = {
        "a": {"profile": "pro", "last_seen": NOW - 10, "est_cost_usd": 1.25, "lines_added": 10,
              "lines_removed": 2, "project_dir": "D:\\AI model\\claude-workspace\\projects\\claude-gui\\"},
        "b": {"profile": "pro", "last_seen": NOW - 5, "est_cost_usd": 0.5, "project_dir": "/home/x/robot"},
        "c": {"profile": "free", "last_seen": NOW - 5, "est_cost_usd": 9.0},
        "d": {"profile": "pro", "last_seen": NOW - 99999, "est_cost_usd": 9.0},
        "e": "junk",
    }
    view = cs.sessions_view(sessions, since=NOW - 3600, profile="pro")
    assert view["count"] == 2
    assert view["est_api_value_usd"] == 1.75
    assert view["lines_added"] == 10 and view["lines_removed"] == 2
    assert [r["session_id"] for r in view["recent"]] == ["b", "a"]
    assert [r["project"] for r in view["recent"]] == ["robot", "claude-gui"]


def test_read_all_tolerates_missing_and_corrupt_files(tmp_path):
    (tmp_path / "claude_status.json").write_text("{nope", encoding="utf-8")
    out = cs.read_all(tmp_path, since=0, now=NOW)
    assert out["pro"]["available"] is False
    assert out["pro_sessions"]["count"] == 0 and out["free_sessions"]["count"] == 0


def test_read_all_with_bridge_files(tmp_path):
    status = {"schema": 1, "pro": {"updated_at": NOW - 60, "model": "Sonnet 5.5", "rate_limits": {
        "five_hour": {"used_percentage": 23.5, "resets_at": NOW + 3600}}}}
    sessions = {"s1": {"profile": "pro", "last_seen": NOW - 60, "est_cost_usd": 0.84}}
    (tmp_path / "claude_status.json").write_text(json.dumps(status), encoding="utf-8")
    (tmp_path / "claude_sessions.json").write_text(json.dumps(sessions), encoding="utf-8")
    out = cs.read_all(tmp_path, since=NOW - 86400, now=NOW)
    assert out["pro"]["five_hour"]["used_pct"] == 23.5
    assert out["pro"]["stale"] is False
    assert out["pro_sessions"]["est_api_value_usd"] == 0.84

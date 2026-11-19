"""Dashboard view of the snapshot written by tools/statusline_bridge.py.

The bridge runs inside the official Claude Code app (status line command). This module
only reads the two small JSON files it writes; it never talks to Anthropic, never reads
credentials and never parses Claude Code transcripts (their format is internal).
"""
from __future__ import annotations

import json
import re
import time
from pathlib import Path
from typing import Any

STALE_AFTER_S = 6 * 3600
WARN_PCT = 70.0
CRITICAL_PCT = 90.0


def default_data_dir() -> Path:
    # app/usage/claude_status.py -> parents[3] = projects/claude-gui
    return Path(__file__).resolve().parents[3] / "data"


def _load(path: Path) -> dict:
    try:
        with open(path, encoding="utf-8") as fh:
            data = json.load(fh)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _num(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return float(value)


def _basename(path: str) -> str:
    """Last folder name of a Windows or POSIX path (Claude Code on Windows reports backslashes)."""
    return re.split(r"[\\/]", path.rstrip("\\/"))[-1] if path else ""


def severity(pct: float | None) -> str:
    if pct is None:
        return "unknown"
    if pct >= CRITICAL_PCT:
        return "critical"
    if pct >= WARN_PCT:
        return "warning"
    return "normal"


def window_view(win: Any, now: float) -> dict:
    """One limit window -> what the meter shows."""
    if not isinstance(win, dict) or _num(win.get("used_percentage")) is None:
        return {"state": "unknown", "used_pct": None, "resets_at": None,
                "reset_in_s": None, "severity": "unknown"}
    pct = max(0.0, min(100.0, _num(win["used_percentage"])))
    resets_at = _num(win.get("resets_at"))
    if resets_at is not None and resets_at <= now:
        # The window has reset since Claude Code last reported; real usage is unknown until the next message.
        return {"state": "reset", "used_pct": None, "resets_at": resets_at,
                "reset_in_s": 0, "severity": "unknown"}
    return {
        "state": "ok",
        "used_pct": round(pct, 1),
        "resets_at": resets_at,
        "reset_in_s": None if resets_at is None else int(resets_at - now),
        "severity": severity(pct),
    }


def profile_view(snapshot: dict, profile: str = "pro", now: float | None = None) -> dict:
    now = time.time() if now is None else now
    snap = snapshot.get(profile)
    if not isinstance(snap, dict) or _num(snap.get("updated_at")) is None:
        return {"available": False, "updated_at": None, "stale": True, "model": None,
                "five_hour": window_view(None, now), "seven_day": window_view(None, now)}
    updated = _num(snap["updated_at"])
    limits = snap.get("rate_limits") if isinstance(snap.get("rate_limits"), dict) else {}
    return {
        "available": True,
        "updated_at": updated,
        "stale": (now - updated) > STALE_AFTER_S,
        "model": str(snap.get("model") or "")[:40] or None,
        "five_hour": window_view(limits.get("five_hour"), now),
        "seven_day": window_view(limits.get("seven_day"), now),
    }


def sessions_view(sessions: dict, since: float, profile: str = "pro", limit: int = 10) -> dict:
    """Sessions active since `since` (epoch seconds) for one profile."""
    rows = []
    for sid, rec in sessions.items():
        if not isinstance(rec, dict) or rec.get("profile", "pro") != profile:
            continue
        last_seen = _num(rec.get("last_seen"))
        if last_seen is None or last_seen < since:
            continue
        rows.append({
            "session_id": str(sid)[:80],
            "name": str(rec.get("name") or "")[:80],
            "project": _basename(str(rec.get("project_dir") or "")),
            "model": str(rec.get("model") or "")[:40],
            "last_seen": last_seen,
            "duration_ms": _num(rec.get("duration_ms")),
            "lines_added": _num(rec.get("lines_added")),
            "lines_removed": _num(rec.get("lines_removed")),
            "est_cost_usd": _num(rec.get("est_cost_usd")),
        })
    rows.sort(key=lambda r: r["last_seen"], reverse=True)
    total = sum(r["est_cost_usd"] or 0.0 for r in rows)
    return {
        "count": len(rows),
        "est_api_value_usd": round(total, 2),
        "lines_added": int(sum(r["lines_added"] or 0 for r in rows)),
        "lines_removed": int(sum(r["lines_removed"] or 0 for r in rows)),
        "recent": rows[:limit],
    }


def read_all(data_dir: Path | None = None, since: float = 0.0, now: float | None = None) -> dict:
    base = data_dir or default_data_dir()
    snapshot = _load(base / "claude_status.json")
    sessions = _load(base / "claude_sessions.json")
    return {
        "pro": profile_view(snapshot, "pro", now),
        "pro_sessions": sessions_view(sessions, since, "pro"),
        "free_sessions": sessions_view(sessions, since, "free"),
    }

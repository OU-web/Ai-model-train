"""Claude Code status line -> claude-gui dashboard bridge.

Claude Code runs this command after each assistant message and passes session data
as JSON on stdin (documented at https://code.claude.com/docs/en/statusline).
For Pro and Max logins that JSON includes rate_limits.five_hour / seven_day
(used_percentage, resets_at). We keep a small snapshot for the dashboard and print
one short status line. setup-claude-pro.ps1 installs it in the claude-pro profile as:
    python "D:/AI model/claude-workspace/projects/claude-gui/tools/statusline_bridge.py" pro

Rules: stdlib only, never raises, ASCII output, and it touches nothing except stdin
and the two files it owns in projects/claude-gui/data/ (override the folder with
CLAUDE_GUI_DATA_DIR, used by the tests). It never reads credentials or transcripts.
"""
from __future__ import annotations

import json
import os
import re
import sys
import tempfile
import time
from pathlib import Path

MAX_SESSIONS = 500
KEEP_DAYS = 60
WINDOWS = ("five_hour", "seven_day")


def _data_dir() -> Path:
    override = os.environ.get("CLAUDE_GUI_DATA_DIR")
    if override:
        return Path(override)
    return Path(__file__).resolve().parents[1] / "data"


def _profile(argv: list[str]) -> str:
    """'pro' or 'free': the status line command passes it; else guess from the profile folder."""
    if len(argv) > 1 and argv[1] in ("pro", "free"):
        return argv[1]
    config_dir = os.environ.get("CLAUDE_CONFIG_DIR", "").rstrip("\\/")
    name = re.split(r"[\\/]", config_dir)[-1].lower() if config_dir else ""
    return "pro" if name == ".claude-pro" else "free"


def _num(value):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return value


def _obj(value) -> dict:
    return value if isinstance(value, dict) else {}


def _text(value, limit: int) -> str:
    return str(value or "")[:limit]


def _load(path: Path) -> dict:
    try:
        with open(path, encoding="utf-8") as fh:
            data = json.load(fh)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _save(path: Path, data: dict) -> None:
    tmp = None
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=path.name + ".", suffix=".tmp")
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(data, fh, separators=(",", ":"))
        for attempt in range(3):  # Windows: a reader may hold the file for a moment
            try:
                os.replace(tmp, path)
                tmp = None
                return
            except PermissionError:
                time.sleep(0.05 * (attempt + 1))
    except Exception:
        pass
    finally:
        if tmp:
            try:
                os.unlink(tmp)
            except Exception:
                pass


def merge_limits(old, new, now: float) -> dict:
    """Keep the last known value of each window; Claude Code omits a window after it resets."""
    out = {k: v for k, v in _obj(old).items() if k in WINDOWS and isinstance(v, dict)}
    for window in WINDOWS:
        win = _obj(_obj(new).get(window))
        pct = _num(win.get("used_percentage"))
        if pct is not None:
            out[window] = {
                "used_percentage": float(pct),
                "resets_at": _num(win.get("resets_at")),
                "seen_at": now,
            }
    return out


def status_line(model: str, ctx_pct, limits: dict, now: float) -> str:
    parts = [model]
    if ctx_pct is not None:
        parts.append(f"ctx {ctx_pct:.0f}%")
    five = _obj(limits.get("five_hour"))
    if five and (five.get("resets_at") is None or five["resets_at"] > now):
        part = f"5h {five['used_percentage']:.0f}%"
        if five.get("resets_at"):
            part += " (resets " + time.strftime("%H:%M", time.localtime(five["resets_at"])) + ")"
        parts.append(part)
    week = _obj(limits.get("seven_day"))
    if week and (week.get("resets_at") is None or week["resets_at"] > now):
        parts.append(f"week {week['used_percentage']:.0f}%")
    line = " | ".join(parts)
    return line.encode("ascii", "replace").decode("ascii")


def update(data: dict, now: float, data_dir: Path, profile: str) -> str:
    model_info = _obj(data.get("model"))
    model = _text(model_info.get("display_name") or model_info.get("id") or "Claude", 40)
    ctx_pct = _num(_obj(data.get("context_window")).get("used_percentage"))
    cost = _obj(data.get("cost"))
    session_id = _text(data.get("session_id"), 80)

    status_path = data_dir / "claude_status.json"
    status = _load(status_path)
    snap = _obj(status.get(profile))
    snap.update({
        "updated_at": now,
        "model": model,
        "version": _text(data.get("version"), 20),
        "session_id": session_id,
        "context_used_pct": ctx_pct,
    })
    snap["rate_limits"] = merge_limits(snap.get("rate_limits"), data.get("rate_limits"), now)
    status[profile] = snap
    status["schema"] = 1
    _save(status_path, status)

    if session_id:
        sessions_path = data_dir / "claude_sessions.json"
        sessions = _load(sessions_path)
        record = _obj(sessions.get(session_id)) or {"first_seen": now}
        workspace = _obj(data.get("workspace"))
        record.update({
            "profile": profile,
            "last_seen": now,
            "name": _text(data.get("session_name"), 80),
            "project_dir": _text(workspace.get("project_dir") or data.get("cwd"), 260),
            "model": model,
            "est_cost_usd": _num(cost.get("total_cost_usd")),
            "duration_ms": _num(cost.get("total_duration_ms")),
            "api_ms": _num(cost.get("total_api_duration_ms")),
            "lines_added": _num(cost.get("total_lines_added")),
            "lines_removed": _num(cost.get("total_lines_removed")),
        })
        sessions[session_id] = record
        cutoff = now - KEEP_DAYS * 86400
        kept = [
            (sid, rec) for sid, rec in sessions.items()
            if isinstance(rec, dict) and (_num(rec.get("last_seen")) or 0) >= cutoff
        ]
        kept.sort(key=lambda item: item[1].get("last_seen") or 0, reverse=True)
        _save(sessions_path, dict(kept[:MAX_SESSIONS]))

    return status_line(model, ctx_pct, snap["rate_limits"], now)


def main() -> None:
    try:
        raw = sys.stdin.read()
        data = json.loads(raw) if raw.strip() else {}
        if not isinstance(data, dict):
            data = {}
        line = update(data, time.time(), _data_dir(), _profile(sys.argv))
    except Exception:
        line = "Claude"
    sys.stdout.write(line + "\n")


if __name__ == "__main__":
    main()

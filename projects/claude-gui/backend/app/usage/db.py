"""Local usage history in data/usage.db (stdlib sqlite3, WAL mode).

Two tables: agent_runs (one row per GUI agent task) and jarvis_replies (one row per
Ollama reply). Timestamps are epoch seconds; per-day buckets use the local calendar.
"""
from __future__ import annotations

import sqlite3
import time
from datetime import date, timedelta
from pathlib import Path

from app.config import DATA_DIR

DB_PATH: Path = DATA_DIR / "usage.db"

_SCHEMA = """
CREATE TABLE IF NOT EXISTS agent_runs (
    task_id TEXT PRIMARY KEY,
    session_id TEXT,
    project TEXT,
    title TEXT,
    autonomy TEXT,
    started_at REAL,
    ended_at REAL,
    status TEXT,
    num_turns INTEGER DEFAULT 0,
    input_tokens INTEGER DEFAULT 0,
    output_tokens INTEGER DEFAULT 0,
    cache_read_tokens INTEGER DEFAULT 0,
    cache_write_tokens INTEGER DEFAULT 0,
    denials INTEGER DEFAULT 0,
    checkpoint_sha TEXT
);
CREATE TABLE IF NOT EXISTS jarvis_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts REAL NOT NULL,
    model TEXT,
    prompt_tokens INTEGER DEFAULT 0,
    output_tokens INTEGER DEFAULT 0,
    eval_ms REAL DEFAULT 0
);
"""

AGENT_COLUMNS = (
    "task_id", "session_id", "project", "title", "autonomy", "started_at", "ended_at", "status",
    "num_turns", "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens",
    "denials", "checkpoint_sha",
)


def connect(path: Path | None = None) -> sqlite3.Connection:
    target = path or DB_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), timeout=5)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.executescript(_SCHEMA)
    return conn


def record_agent_run(run: dict, path: Path | None = None) -> None:
    """Insert or replace one agent run. Missing keys are stored as NULL/0."""
    values = [run.get(col) for col in AGENT_COLUMNS]
    placeholders = ",".join("?" * len(AGENT_COLUMNS))
    cols = ",".join(AGENT_COLUMNS)
    with connect(path) as conn:
        conn.execute(f"INSERT OR REPLACE INTO agent_runs ({cols}) VALUES ({placeholders})", values)
    conn.close()


def record_jarvis_reply(
    model: str,
    prompt_tokens: int,
    output_tokens: int,
    eval_ms: float,
    ts: float | None = None,
    path: Path | None = None,
) -> None:
    with connect(path) as conn:
        conn.execute(
            "INSERT INTO jarvis_replies (ts, model, prompt_tokens, output_tokens, eval_ms) VALUES (?,?,?,?,?)",
            (ts if ts is not None else time.time(), model, int(prompt_tokens or 0), int(output_tokens or 0), float(eval_ms or 0)),
        )
    conn.close()


def get_agent_run(task_id: str, path: Path | None = None) -> dict | None:
    with connect(path) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute("SELECT * FROM agent_runs WHERE task_id = ?", (task_id,)).fetchone()
    conn.close()
    return dict(row) if row else None


def per_day(
    table: str,
    column: str,
    days: int,
    today: date | None = None,
    path: Path | None = None,
    time_col: str | None = None,
) -> list[dict]:
    """One {day, value} per local calendar day, oldest first, missing days as 0.

    `table` and `column` come from this module only (never from a request).
    """
    if table not in {"agent_runs", "jarvis_replies"}:
        raise ValueError("unknown table")
    ts_col = time_col or ("started_at" if table == "agent_runs" else "ts")
    end = today or date.today()
    start = end - timedelta(days=days - 1)
    sql = (
        f"SELECT date({ts_col}, 'unixepoch', 'localtime') AS day, SUM({column}) AS value "
        f"FROM {table} WHERE date({ts_col}, 'unixepoch', 'localtime') BETWEEN ? AND ? GROUP BY day"
    )
    with connect(path) as conn:
        found = {row[0]: row[1] or 0 for row in conn.execute(sql, (start.isoformat(), end.isoformat()))}
    conn.close()
    out = []
    for i in range(days):
        d = (start + timedelta(days=i)).isoformat()
        out.append({"day": d, "value": found.get(d, 0)})
    return out


def recent_agent_runs(limit: int = 10, path: Path | None = None) -> list[dict]:
    """Newest agent runs first. ``limit`` is clamped to 1..50."""
    limit = max(1, min(int(limit), 50))
    with connect(path) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT * FROM agent_runs ORDER BY started_at DESC LIMIT ?", (limit,)
        ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def purge(history_days: int, now: float | None = None, path: Path | None = None) -> int:
    """Delete rows older than history_days. Returns the number of deleted rows."""
    cutoff = (now if now is not None else time.time()) - history_days * 86400
    deleted = 0
    with connect(path) as conn:
        deleted += conn.execute("DELETE FROM agent_runs WHERE started_at < ?", (cutoff,)).rowcount
        deleted += conn.execute("DELETE FROM jarvis_replies WHERE ts < ?", (cutoff,)).rowcount
    conn.close()
    return deleted

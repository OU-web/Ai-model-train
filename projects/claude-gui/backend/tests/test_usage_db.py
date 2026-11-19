import sqlite3
import time
from datetime import date

from app.usage import db


def test_wal_mode_and_tables_created(tmp_path):
    path = tmp_path / "usage.db"
    conn = db.connect(path)
    mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
    names = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    conn.close()
    assert mode.lower() == "wal"
    assert {"agent_runs", "jarvis_replies"} <= names


def test_record_and_get_agent_run(tmp_path):
    path = tmp_path / "usage.db"
    now = time.time()
    db.record_agent_run(
        {"task_id": "t1", "project": "demo", "status": "finished", "started_at": now,
         "num_turns": 3, "input_tokens": 100, "output_tokens": 20, "denials": 1},
        path,
    )
    row = db.get_agent_run("t1", path)
    assert row["status"] == "finished"
    assert row["num_turns"] == 3
    assert row["denials"] == 1
    assert row["cache_read_tokens"] == 0 or row["cache_read_tokens"] is None


def test_record_agent_run_replaces_same_task(tmp_path):
    path = tmp_path / "usage.db"
    db.record_agent_run({"task_id": "t1", "status": "running", "started_at": time.time()}, path)
    db.record_agent_run({"task_id": "t1", "status": "finished", "started_at": time.time()}, path)
    assert db.get_agent_run("t1", path)["status"] == "finished"


def test_record_jarvis_reply(tmp_path):
    path = tmp_path / "usage.db"
    db.record_jarvis_reply("qwen3:8b", 50, 10, 1200.0, path=path)
    conn = sqlite3.connect(str(path))
    rows = conn.execute("SELECT model, prompt_tokens, output_tokens, eval_ms FROM jarvis_replies").fetchall()
    conn.close()
    assert rows == [("qwen3:8b", 50, 10, 1200.0)]


def test_per_day_fills_missing_days_with_zero(tmp_path):
    path = tmp_path / "usage.db"
    today = date(2026, 11, 19)
    noon_today = time.mktime(date(2026, 11, 19).timetuple()) + 12 * 3600
    db.record_agent_run({"task_id": "a", "started_at": noon_today, "input_tokens": 7}, path)
    db.record_agent_run({"task_id": "b", "started_at": noon_today, "input_tokens": 3}, path)
    series = db.per_day("agent_runs", "input_tokens", days=3, today=today, path=path)
    assert [p["day"] for p in series] == ["2026-11-17", "2026-11-18", "2026-11-19"]
    assert [p["value"] for p in series] == [0, 0, 10]


def test_per_day_rejects_unknown_table(tmp_path):
    import pytest

    with pytest.raises(ValueError):
        db.per_day("sqlite_master", "name", days=1, path=tmp_path / "usage.db")


def test_purge_removes_only_old_rows(tmp_path):
    path = tmp_path / "usage.db"
    now = 2_000_000_000.0
    day = 86400
    db.record_agent_run({"task_id": "old", "started_at": now - 100 * day}, path)
    db.record_agent_run({"task_id": "new", "started_at": now - 1 * day}, path)
    db.record_jarvis_reply("m", 1, 1, 1.0, ts=now - 100 * day, path=path)
    db.record_jarvis_reply("m", 1, 1, 1.0, ts=now - 1 * day, path=path)
    deleted = db.purge(history_days=90, now=now, path=path)
    assert deleted == 2
    assert db.get_agent_run("old", path) is None
    assert db.get_agent_run("new", path) is not None

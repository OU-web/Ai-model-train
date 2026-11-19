import time
from pathlib import Path
from types import SimpleNamespace

from app.agent import runner
from app.agent.autonomy import AutonomyMode
from app.usage import db
from app.usage.recording import build_run_row, record_run, token_totals


def test_snake_case_usage_keys_are_read():
    usage = {"input_tokens": 10, "output_tokens": 4, "cache_read_input_tokens": 7,
             "cache_creation_input_tokens": 2}
    assert token_totals(usage) == {"input_tokens": 10, "output_tokens": 4,
                                   "cache_read_tokens": 7, "cache_write_tokens": 2}


def test_camel_case_model_usage_is_summed_when_usage_missing():
    model_usage = {
        "a": {"inputTokens": 5, "outputTokens": 1, "cacheReadInputTokens": 0,
              "cacheCreationInputTokens": 3},
        "b": {"inputTokens": 6, "outputTokens": 2, "cacheReadInputTokens": 4,
              "cacheCreationInputTokens": 0},
    }
    assert token_totals(None, model_usage) == {"input_tokens": 11, "output_tokens": 3,
                                               "cache_read_tokens": 4, "cache_write_tokens": 3}


def test_missing_and_bad_values_count_as_zero():
    assert token_totals(None, None) == {"input_tokens": 0, "output_tokens": 0,
                                        "cache_read_tokens": 0, "cache_write_tokens": 0}
    assert token_totals({"input_tokens": True, "output_tokens": "9"})["input_tokens"] == 0


def test_build_row_counts_denials_and_truncates_title():
    row = build_run_row(
        task_id="t", project="demo", title="x" * 500, autonomy="ask", started_at=1.0,
        status="completed", num_turns=3, usage={"input_tokens": 2},
        permission_denials=[{"tool_name": "Bash"}, {"tool_name": "Write"}], checkpoint_sha="abc",
    )
    assert row["denials"] == 2
    assert len(row["title"]) == 200
    assert row["checkpoint_sha"] == "abc"
    assert row["input_tokens"] == 2


def test_record_run_writes_row(tmp_path):
    path = tmp_path / "usage.db"
    row = build_run_row(task_id="r1", project="demo", title="t", autonomy="auto",
                        started_at=time.time(), status="limit")
    assert record_run(row, path) is True
    assert db.get_agent_run("r1", path)["status"] == "limit"


def test_record_run_never_raises(tmp_path, monkeypatch):
    def boom(*_a, **_k):
        raise OSError("locked")

    monkeypatch.setattr(db, "record_agent_run", boom)
    assert record_run({"task_id": "x"}) is False


def _state(status, error=None, checkpoint=None):
    return SimpleNamespace(task_id="task-1", status=status, error=error,
                           checkpoint=checkpoint, created=time.time() - 2)


def test_runner_record_usage_maps_limit_and_cancel(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DB_PATH", tmp_path / "usage.db")
    r = runner.AgentRunner()
    project = Path("projects/demo")

    r._record_usage(_state("failed", "Reached the turn limit"), project, AutonomyMode.ASK,
                    "do it", {"subtype": "error_max_turns", "num_turns": 40})
    assert db.get_agent_run("task-1")["status"] == "limit"

    r._record_usage(_state("failed", "cancelled"), project, AutonomyMode.ASK, "do it", {})
    assert db.get_agent_run("task-1")["status"] == "cancelled"


def test_runner_record_usage_stores_checkpoint_and_tokens(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DB_PATH", tmp_path / "usage.db")
    r = runner.AgentRunner()
    r._record_usage(
        _state("completed", checkpoint="deadbeef"), Path("projects/demo"), AutonomyMode.AUTO,
        "build it",
        {"subtype": "success", "num_turns": 5, "usage": {"input_tokens": 90, "output_tokens": 12},
         "permission_denials": [{"tool_name": "Bash"}]},
    )
    row = db.get_agent_run("task-1")
    assert row["status"] == "completed"
    assert row["checkpoint_sha"] == "deadbeef"
    assert row["input_tokens"] == 90
    assert row["denials"] == 1
    assert row["autonomy"] == "auto"
    assert row["project"] == "demo"


async def test_real_result_message_usage_is_written_to_usage_db(tmp_path, monkeypatch):
    """Drive runner._run with the real SDK ResultMessage class and check the stored row."""
    import sys
    import types

    from claude_agent_sdk import ResultMessage

    from app.usage import auth_probe

    monkeypatch.setattr(db, "DB_PATH", tmp_path / "usage.db")
    monkeypatch.setattr(runner, "workspace_root", lambda: tmp_path)
    monkeypatch.setattr(auth_probe, "check", lambda *a, **k: {"blocked": False})
    project = tmp_path / "projects" / "demo"
    project.mkdir(parents=True)

    usage = {"input_tokens": 120, "output_tokens": 30,
             "cache_read_input_tokens": 500, "cache_creation_input_tokens": 40}
    denials = [{"tool_name": "Bash", "tool_input": {"command": "rm -rf x"}}]

    class _Client:
        def __init__(self, options=None):
            self.options = options

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def query(self, prompt):
            self.prompt = prompt

        async def receive_response(self):
            yield ResultMessage(
                subtype="success", duration_ms=5, duration_api_ms=4, is_error=False,
                num_turns=4, session_id="sess-1", result="All done.",
                usage=usage, permission_denials=denials,
                model_usage={"m": {"inputTokens": 120, "outputTokens": 30}},
            )

    fake = types.ModuleType("claude_agent_sdk")
    fake.ClaudeSDKClient = _Client
    fake.ClaudeAgentOptions = lambda **kw: SimpleNamespace(kw=kw)
    monkeypatch.setitem(sys.modules, "claude_agent_sdk", fake)

    from app.agent.runner import TaskState
    state = TaskState(task_id="real-1", project="demo", checkpoint="cafe123")
    await runner.AgentRunner()._run(
        state, "build it", project, 10, AutonomyMode.AUTO, False, None)

    assert state.status == "completed" and state.output == "All done."
    row = db.get_agent_run("real-1")
    assert row["status"] == "completed"
    assert row["input_tokens"] == 120
    assert row["output_tokens"] == 30
    assert row["cache_read_tokens"] == 500
    assert row["cache_write_tokens"] == 40
    assert row["denials"] == 1
    assert row["num_turns"] == 4
    assert row["checkpoint_sha"] == "cafe123"
    assert row["session_id"] == "sess-1"
    assert row["autonomy"] == "auto"

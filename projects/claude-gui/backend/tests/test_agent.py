"""Tests for the coding agent: path rules, permissions, approvals, runner, routes.

Fast tests use a fake Claude Agent SDK. The two integration tests talk to the
real gateway and only run with:  RUN_INTEGRATION=1 python -m pytest -m integration -q
"""
import asyncio
import os
import shutil
import sys
import types
import uuid
from pathlib import Path

import pytest

from app.agent import paths, permissions, runner

ORIGIN = "http://localhost:5173"
HOST = "localhost:5173"


# --------------------------------------------------------------------------
# fixtures
# --------------------------------------------------------------------------
@pytest.fixture
def ws(tmp_path, monkeypatch):
    """A temporary workspace: CLAUDE.md, projects/demo and projects/other."""
    (tmp_path / "CLAUDE.md").write_text("rules")
    (tmp_path / "projects" / "demo").mkdir(parents=True)
    (tmp_path / "projects" / "other").mkdir(parents=True)
    (tmp_path / "projects" / "demo" / "README.md").write_text("hi")
    monkeypatch.setattr(paths, "PROJECT_ROOT", tmp_path)
    return tmp_path


@pytest.fixture
def demo(ws):
    return paths.resolve_project("demo")


class _Ctx:
    def __init__(self, tool_use_id):
        self.tool_use_id = tool_use_id


# --------------------------------------------------------------------------
# paths
# --------------------------------------------------------------------------
def test_resolve_project_valid(ws, demo):
    assert demo == (ws / "projects" / "demo").resolve()


@pytest.mark.parametrize("bad", ["", "..", "../x", "a/b", "a\\b", "/etc", "C:\\x", "x\x00y", ".hidden/.."])
def test_resolve_project_rejects_bad_names(ws, bad):
    with pytest.raises(ValueError):
        paths.resolve_project(bad)


def test_resolve_project_missing(ws):
    with pytest.raises(ValueError, match="does not exist"):
        paths.resolve_project("missing")


def test_is_inside_cases(ws, demo):
    assert paths.is_inside(demo, "README.md")
    assert paths.is_inside(demo, str(demo / "a" / "b.txt"))
    assert not paths.is_inside(demo, "../other/x")
    assert not paths.is_inside(demo, str(ws / "CLAUDE.md"))
    # relative paths are resolved against the folder the agent runs in (the workspace)
    assert not paths.is_inside(demo, "README.md", base=ws)
    assert paths.is_inside(demo, "projects/demo/README.md", base=ws)


def test_symlink_escape(ws, demo):
    try:
        os.symlink(ws / "projects" / "other", demo / "link", target_is_directory=True)
    except (OSError, NotImplementedError):
        pytest.skip("cannot create symlinks here (Windows needs Developer Mode)")
    assert not paths.is_inside(demo, "link/x")


def test_project_path(ws, demo):
    assert paths.project_path("demo", "sub/f.txt").relative == "sub/f.txt"
    with pytest.raises(PermissionError):
        paths.project_path("demo", "../other/x")


def test_is_secret_path():
    assert paths.is_secret_path("a/.env")
    assert paths.is_secret_path(".env.local")
    assert not paths.is_secret_path(".env.example")
    assert not paths.is_secret_path("main.py")


# --------------------------------------------------------------------------
# permissions.decide
# --------------------------------------------------------------------------
def _d(tool, tool_input, demo, ws, env_files=False):
    return permissions.decide(tool, tool_input, demo, ws, env_files)[0]


def test_decide_tools(ws, demo):
    a = str(demo)
    assert _d("Skill", {"skill": "x"}, demo, ws) == "allow"
    assert _d("Bash", {"command": "ls"}, demo, ws) == "ask"
    assert _d("WebFetch", {"url": "x"}, demo, ws) == "deny"
    assert _d("Write", {"file_path": a + "/a.txt"}, demo, ws) == "allow"
    assert _d("Write", {"file_path": str(ws / "CLAUDE.md")}, demo, ws) == "deny"
    assert _d("Write", {"file_path": str(ws / "projects" / "other" / "a")}, demo, ws) == "deny"
    assert _d("Write", {"file_path": a + "/.env"}, demo, ws) == "deny"
    assert _d("Write", {}, demo, ws) == "deny"
    assert _d("Read", {"file_path": "README.md"}, demo, ws) == "deny"  # resolves to workspace README.md
    assert _d("Read", {"file_path": "projects/demo/README.md"}, demo, ws) == "allow"
    assert _d("Read", {"file_path": a + "/.env.example"}, demo, ws) == "allow"


def test_decide_search_tools(ws, demo):
    a = str(demo)
    assert _d("Glob", {"pattern": "**/*.py"}, demo, ws) == "deny"  # no explicit path
    assert _d("Glob", {"pattern": "**/*.py", "path": a}, demo, ws) == "allow"
    assert _d("Glob", {"pattern": "../**", "path": a}, demo, ws) == "deny"
    assert _d("Glob", {"pattern": str(ws) + "/**/*.md", "path": a}, demo, ws) == "deny"
    assert _d("Glob", {"pattern": a + "/**/*.md", "path": a}, demo, ws) == "allow"
    assert _d("Grep", {"pattern": "(foo|bar)", "path": a}, demo, ws) == "allow"
    assert _d("Grep", {"pattern": "../..", "path": a}, demo, ws) == "allow"  # regex, not a path
    assert _d("Grep", {"pattern": "x", "path": a, "glob": "../*"}, demo, ws) == "deny"
    assert _d("Grep", {"pattern": "x", "path": a}, demo, ws, env_files=True) == "deny"
    assert _d("LS", {"path": a}, demo, ws) == "allow"
    assert _d("LS", {"path": str(ws)}, demo, ws) == "deny"


def test_has_env_files(demo):
    assert not permissions.has_env_files(demo)
    (demo / ".env.local").write_text("k=v")
    assert permissions.has_env_files(demo)


# --------------------------------------------------------------------------
# fake SDK
# --------------------------------------------------------------------------
class PermissionResultAllow:
    def __init__(self, **kw):
        self.behavior = "allow"


class PermissionResultDeny:
    def __init__(self, message="", interrupt=False):
        self.behavior, self.message = "deny", message


class ClaudeAgentOptions:
    def __init__(self, **kw):
        self.kw = kw


class TextBlock:
    def __init__(self, text):
        self.text = text


class ToolUseBlock:
    def __init__(self, id, name, input):
        self.id, self.name, self.input = id, name, input


class ToolResultBlock:
    def __init__(self, tool_use_id, content, is_error=False):
        self.tool_use_id, self.content, self.is_error = tool_use_id, content, is_error


class AssistantMessage:
    def __init__(self, content):
        self.content = content


class UserMessage:
    def __init__(self, content):
        self.content = content


class ResultMessage:
    def __init__(self, result, is_error=False, subtype="success"):
        self.result, self.is_error, self.subtype = result, is_error, subtype


MODE = {"value": "ok"}


class ClaudeSDKClient:
    def __init__(self, options=None):
        self.options = options

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False

    async def query(self, prompt):
        self.prompt = prompt

    async def receive_response(self):
        can_use = self.options.kw["can_use_tool"]
        root = Path(self.options.kw["cwd"])
        yield AssistantMessage([TextBlock("working"), ToolUseBlock("t1", "Write", {"file_path": "x"})])
        outside = await can_use("Write", {"file_path": str(root / "CLAUDE.md")}, _Ctx("t2"))
        assert outside.behavior == "deny"
        inside = await can_use("Write", {"file_path": str(root / "projects" / "demo" / "a.txt")}, _Ctx("t3"))
        assert inside.behavior == "allow"
        if MODE["value"] == "bash":
            res = await can_use("Bash", {"command": "echo hi"}, _Ctx("t4"))
            assert res.behavior == "allow"
        yield UserMessage([ToolResultBlock("t1", "ok freellmapi-SECRET123 done")])
        if MODE["value"] == "maxturns":
            yield ResultMessage("", True, "error_max_turns")
        else:
            yield ResultMessage("All done.")


@pytest.fixture
def fake_sdk(monkeypatch):
    mod = types.ModuleType("claude_agent_sdk")
    for cls in (PermissionResultAllow, PermissionResultDeny, ClaudeAgentOptions, ClaudeSDKClient):
        setattr(mod, cls.__name__, cls)
    monkeypatch.setitem(sys.modules, "claude_agent_sdk", mod)
    MODE["value"] = "ok"
    return mod


# --------------------------------------------------------------------------
# approvals
# --------------------------------------------------------------------------
async def test_bash_approval_flow(ws, demo, fake_sdk):
    events = []

    async def emit(kind, **data):
        events.append((kind, data))

    broker = permissions.ApprovalBroker()
    can_use = permissions.make_can_use_tool(demo, ws, broker, emit, "task1")

    task = asyncio.create_task(can_use("Bash", {"command": "echo hi"}, _Ctx("tu1")))
    await asyncio.sleep(0.05)
    assert events[0][0] == "approval_request" and events[0][1]["command"] == "echo hi"
    assert broker.resolve("other-task", "tu1", True) is False
    assert broker.resolve("task1", "tu1", True) is True
    assert (await task).behavior == "allow"

    task = asyncio.create_task(can_use("Bash", {"command": "rm x"}, _Ctx("tu2")))
    await asyncio.sleep(0.05)
    broker.resolve("task1", "tu2", False)
    assert (await task).behavior == "deny"


async def test_bash_approval_timeout_denies(ws, demo, fake_sdk, monkeypatch):
    monkeypatch.setattr(permissions, "APPROVAL_TIMEOUT_S", 0.05)

    async def emit(kind, **data):
        pass

    can_use = permissions.make_can_use_tool(demo, ws, permissions.ApprovalBroker(), emit, "t")
    assert (await can_use("Bash", {"command": "x"}, _Ctx("tu3"))).behavior == "deny"


async def test_denied_tool_emits_event(ws, demo, fake_sdk):
    events = []

    async def emit(kind, **data):
        events.append(kind)

    can_use = permissions.make_can_use_tool(demo, ws, permissions.ApprovalBroker(), emit, "t")
    result = await can_use("Write", {"file_path": str(ws / "CLAUDE.md")}, _Ctx("tu4"))
    assert result.behavior == "deny" and events == ["tool_denied"]


# --------------------------------------------------------------------------
# runner
# --------------------------------------------------------------------------
async def _collect(state):
    return [e async for e in state.iter_events(heartbeat=1)]


async def test_runner_streams_and_completes(ws, demo, fake_sdk):
    r = runner.AgentRunner()
    task_id = await r.submit_task("do it", "demo", 5)
    state = r.get_state(task_id)
    events = await asyncio.wait_for(_collect(state), 10)
    types_ = [e["type"] for e in events]
    assert types_[0] == "task_started" and types_[-1] == "task_completed"
    assert {"tool_use", "tool_denied", "tool_result"} <= set(types_)
    result = [e for e in events if e["type"] == "tool_result"][0]
    assert "SECRET123" not in result["output"]
    assert state.status == "completed" and state.output == "All done."
    assert await _collect(state) == events  # late subscribers get the full history
    await r.shutdown()


async def test_runner_max_turns_fails_cleanly(ws, demo, fake_sdk):
    MODE["value"] = "maxturns"
    r = runner.AgentRunner()
    state = r.get_state(await r.submit_task("do it", "demo", 3))
    events = await asyncio.wait_for(_collect(state), 10)
    assert events[-1]["type"] == "task_failed" and "turn limit" in events[-1]["error"]
    await r.shutdown()


async def test_runner_rejects_bad_project_without_using_quota(ws, fake_sdk):
    r = runner.AgentRunner()
    with pytest.raises(ValueError):
        await r.submit_task("hi", "../x", 5)
    assert r._daily_count == 0


async def test_runner_daily_limit_and_rollover(ws, fake_sdk, monkeypatch):
    import datetime

    r = runner.AgentRunner()
    r.DAILY_TASK_LIMIT = 1
    await r.submit_task("a", "demo", 3)
    with pytest.raises(runner.DailyLimitError):
        await r.submit_task("b", "demo", 3)
    monkeypatch.setattr(runner, "_today", lambda: datetime.date.today() + datetime.timedelta(days=1))
    await r.submit_task("c", "demo", 3)  # new day: allowed again
    await r.shutdown()


# --------------------------------------------------------------------------
# routes (need the app to include the agent router)
# --------------------------------------------------------------------------
def _headers(token=True):
    from app.security import API_TOKEN

    h = {"Origin": ORIGIN, "Host": HOST}
    if token:
        h["X-API-TOKEN"] = API_TOKEN
    return h


def test_routes_require_token():
    from fastapi.testclient import TestClient
    from app.main import app

    r = TestClient(app).post(
        "/api/v1/coding-agent/task",
        json={"prompt": "x", "project": "demo"},
        headers=_headers(token=False),
    )
    assert r.status_code == 401


def test_routes_bad_project_and_unknown_ids():
    from fastapi.testclient import TestClient
    from app.main import app

    c = TestClient(app)
    r = c.post("/api/v1/coding-agent/task", json={"prompt": "x", "project": "../x"}, headers=_headers())
    assert r.status_code == 400
    assert c.get("/api/v1/coding-agent/task/nope", headers=_headers()).status_code == 404
    assert c.get("/api/v1/coding-agent/stream/nope", headers=_headers()).status_code == 404
    r = c.post(
        "/api/v1/coding-agent/approve",
        json={"task_id": "nope", "tool_use_id": "x", "decision": "allow"},
        headers=_headers(),
    )
    assert r.status_code == 404


# --------------------------------------------------------------------------
# integration (real gateway)
# --------------------------------------------------------------------------
pytestmark_integration = pytest.mark.skipif(
    os.environ.get("RUN_INTEGRATION") != "1", reason="set RUN_INTEGRATION=1 to run"
)


async def _run_real(prompt, project, max_turns=8):
    r = runner.AgentRunner()
    state = r.get_state(await r.submit_task(prompt, project, max_turns))

    async def drain():
        async for event in state.iter_events():
            if event["type"] == "approval_request":
                r.broker.resolve(state.task_id, event["tool_use_id"], False)  # never run Bash in tests

    await asyncio.wait_for(drain(), 240)
    return state


@pytest.mark.integration
@pytestmark_integration
async def test_integration_agent_creates_file_in_project():
    name = f"zz-it-{uuid.uuid4().hex[:6]}"
    folder = paths.projects_dir() / name
    folder.mkdir()
    try:
        state = await _run_real("Create a file named hello.txt containing exactly: hi", name)
        assert state.status == "completed", state.error
        assert (folder / "hello.txt").is_file()
    finally:
        shutil.rmtree(folder, ignore_errors=True)


@pytest.mark.integration
@pytestmark_integration
async def test_integration_agent_sees_workspace_skills():
    name = f"zz-it-{uuid.uuid4().hex[:6]}"
    folder = paths.projects_dir() / name
    folder.mkdir()
    try:
        state = await _run_real("List the names of the skills available to you, comma separated.", name, 6)
        assert state.status == "completed", state.error
        assert "cinematic-web" in state.output.lower()
    finally:
        shutil.rmtree(folder, ignore_errors=True)

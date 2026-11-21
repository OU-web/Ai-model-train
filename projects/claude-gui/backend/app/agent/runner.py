"""Runs coding-agent tasks through the Claude Agent SDK and streams events.

Every event is a JSON object with a ``type``:
  task_started      task_id, project
  checkpoint        commit, branch          (git checkpoint saved before the run)
  checkpoint_failed reason                  (run continues without a checkpoint)
  assistant_delta   turn, text              (partial text token chunk, live only)
  thinking_delta    turn, text              (partial thinking chunk, live only)
  assistant_text    turn, text              (full text block; replaces the deltas)
  thinking          turn, text              (full thinking block; replaces the deltas)
  tool_use          turn, tool_use_id, tool_name, tool_input
  tool_result       tool_use_id, output, is_error
  approval_request  tool_use_id, tool_name, command, description
  tool_denied       tool_name, reason
  task_completed    task_id, output
  task_failed       task_id, error
  ping              heartbeat
"""
from __future__ import annotations

import asyncio
import logging
import os
import re
import time
import uuid
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path
from typing import Any, AsyncIterator

from app.agent.paths import is_inside, resolve_project, workspace_root
from app.settings_store import load_settings
from app.agent.permissions import ApprovalBroker, make_can_use_tool
from app.agent.autonomy import AutonomyMode, parse_autonomy
from app.agent.checkpoint import create as checkpoint_create
from app.usage import auth_probe
from app.usage.recording import build_run_row, record_run

logger = logging.getLogger(__name__)

_ENV_KEYS = (
    "ANTHROPIC_BASE_URL",
    "ANTHROPIC_AUTH_TOKEN",
    "ANTHROPIC_API_KEY",
    "ANTHROPIC_MODEL",
    "ANTHROPIC_DEFAULT_SONNET_MODEL",
    "ANTHROPIC_DEFAULT_OPUS_MODEL",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL",
)
_SECRET_RE = re.compile(r"(freellmapi-[A-Za-z0-9_-]+|sk-[A-Za-z0-9_-]{12,}|Bearer\s+\S+)")
_TERMINAL = ("task_completed", "task_failed")
_KEEP_FINISHED_S = 3600


class DailyLimitError(RuntimeError):
    """Raised when the daily task cap is reached."""


def _today() -> date:
    return date.today()


def _within(parent: Path, child: Path) -> bool:
    return child == parent or parent in child.parents


def redact(text: str) -> str:
    return _SECRET_RE.sub("[REDACTED]", text)


def _stream_delta(event: Any) -> tuple[str, str] | None:
    """Map a raw Anthropic stream event to ("assistant_delta" | "thinking_delta", text).

    Returns None for every other event (message_start, block starts and stops, tool
    input json deltas, and so on). Each chunk is redacted on its own; a secret split
    across two chunks can slip past, so the final, fully redacted block event is the
    authoritative text and replaces the deltas on the client.
    """
    if not isinstance(event, dict) or event.get("type") != "content_block_delta":
        return None
    delta = event.get("delta") or {}
    if not isinstance(delta, dict):
        return None
    if delta.get("type") == "text_delta" and delta.get("text"):
        return "assistant_delta", redact(str(delta["text"]))
    if delta.get("type") == "thinking_delta" and delta.get("thinking"):
        return "thinking_delta", redact(str(delta["thinking"]))
    return None


def _clip(value: Any, limit: int = 4000) -> str:
    text = redact(str(value))
    return text if len(text) <= limit else text[:limit] + "...[truncated]"


def _clip_input(data: Any) -> Any:
    if isinstance(data, dict):
        return {str(k): _clip_input(v) for k, v in data.items()}
    if isinstance(data, (list, tuple)):
        return [_clip_input(v) for v in data]
    if isinstance(data, str):
        return _clip(data, 2000)
    return data


def gateway_env() -> dict[str, str]:
    """Gateway settings handed to the SDK process. Values are never logged."""
    return {k: os.environ[k] for k in _ENV_KEYS if os.environ.get(k)}


def validate_attachments(project_dir: Path, attachments: list[str] | None) -> list[str]:
    """Validate that every attachment path resolves inside ``projects/<name>/inputs/``.

    Returns the list of relative paths (forward slashes) to hand to the agent.
    Raises ``ValueError`` if any path escapes the project or is missing.
    """
    if not attachments:
        return []
    inputs = project_dir / "inputs"
    valid: list[str] = []
    for raw in attachments:
        if not isinstance(raw, str) or not raw.strip():
            raise ValueError(f"invalid attachment path: {raw!r}")
        if not is_inside(project_dir, raw, base=project_dir):
            raise ValueError(f"attachment {raw!r} is outside the project")
        resolved = (project_dir / raw).resolve()
        if not _within(project_dir, resolved) or not _within(inputs, resolved):
            raise ValueError(f"attachment {raw!r} must live in projects/{project_dir.name}/inputs/")
        if not resolved.is_file():
            raise ValueError(f"attachment {raw!r} does not exist")
        valid.append(resolved.relative_to(project_dir).as_posix())
    return valid


def permission_mode_for(autonomy: AutonomyMode, confirm_unrestricted: bool) -> str:
    """Map an autonomy mode to a Claude Agent SDK ``permission_mode``.

    Valid values (read from the installed SDK source): ``default``,
    ``acceptEdits``, ``bypassPermissions``, ``plan``, ``dontAsk``, ``auto``.
    ``ask`` and ``auto`` keep ``default`` so the ``can_use_tool`` callback
    decides; ``unrestricted`` only switches to ``bypassPermissions`` when the
    caller explicitly confirmed it.
    """
    if autonomy == AutonomyMode.UNRESTRICTED:
        return "bypassPermissions" if confirm_unrestricted else "default"
    return "default"


@dataclass
class TaskState:
    task_id: str
    project: str
    status: str = "running"  # running | completed | failed
    output: str = ""
    error: str | None = None
    done: bool = False
    created: float = field(default_factory=time.time)
    events: list[dict[str, Any]] = field(default_factory=list)
    checkpoint: str | None = None  # git sha saved before the run; None if none was made
    _cond: asyncio.Condition = field(default_factory=asyncio.Condition, repr=False)

    async def emit(self, type_: str, **data: Any) -> None:
        async with self._cond:
            self.events.append({"type": type_, **data})
            self._cond.notify_all()

    async def finish(self, status: str, output: str = "", error: str | None = None) -> None:
        async with self._cond:
            if self.done:
                return
            self.status, self.output, self.error, self.done = status, output, error, True
            if status == "completed":
                self.events.append({"type": "task_completed", "task_id": self.task_id, "output": output})
            else:
                self.events.append({"type": "task_failed", "task_id": self.task_id, "error": error or "failed"})
            self._cond.notify_all()

    async def iter_events(self, heartbeat: float = 15.0) -> AsyncIterator[dict[str, Any]]:
        """Yield every event from the start (late subscribers get the history)."""
        idx = 0
        while True:
            async with self._cond:
                if idx >= len(self.events) and not self.done:
                    try:
                        await asyncio.wait_for(self._cond.wait(), timeout=heartbeat)
                    except asyncio.TimeoutError:
                        pass
                batch = self.events[idx:]
                idx = len(self.events)
                finished = self.done
            if not batch and not finished:
                yield {"type": "ping"}
                continue
            for event in batch:
                yield event
            if finished:
                return

    def snapshot(self) -> dict[str, Any]:
        return {
            "task_id": self.task_id,
            "project": self.project,
            "status": self.status,
            "output": self.output,
            "error": self.error,
        }


class AgentRunner:
    # Optional override for tests. None means "use agent.daily_run_cap from settings".
    DAILY_TASK_LIMIT: int | None = None

    def __init__(self) -> None:
        self.tasks: dict[str, TaskState] = {}
        self.broker = ApprovalBroker()
        self._bg: set[asyncio.Task] = set()
        self._daily_date = _today()
        self._daily_count = 0

    def _daily_cap(self) -> int:
        if self.DAILY_TASK_LIMIT is not None:
            return int(self.DAILY_TASK_LIMIT)
        return load_settings().agent.daily_run_cap

    def _check_daily_limit(self) -> None:
        today = _today()
        if today != self._daily_date:
            self._daily_date, self._daily_count = today, 0
        cap = self._daily_cap()
        if self._daily_count >= cap:
            raise DailyLimitError(f"daily task limit ({cap}) reached")
        self._daily_count += 1

    def _cleanup(self) -> None:
        cutoff = time.time() - _KEEP_FINISHED_S
        for tid, st in list(self.tasks.items()):
            if st.done and st.created < cutoff:
                self.tasks.pop(tid, None)

    def get_state(self, task_id: str) -> TaskState | None:
        return self.tasks.get(task_id)

    async def submit_task(
        self,
        prompt: str,
        project: str,
        max_turns: int,
        autonomy: AutonomyMode = AutonomyMode.ASK,
        confirm_unrestricted: bool = False,
        attachments: list[str] | None = None,
    ) -> str:
        project_dir = resolve_project(project)  # ValueError for bad or missing projects
        valid_attachments = validate_attachments(project_dir, attachments)
        self._check_daily_limit()  # counted only for valid requests
        self._cleanup()
        settings = load_settings()
        max_turns = max(1, min(int(max_turns), settings.agent.max_turns, 100))
        task_id = uuid.uuid4().hex[:12]
        state = TaskState(task_id=task_id, project=project_dir.name)
        self.tasks[task_id] = state
        await state.emit("task_started", task_id=task_id, project=project_dir.name)
        # Checkpoint before the run (never blocks the task; never raises).
        cp = await asyncio.to_thread(checkpoint_create, project_dir, task_id)
        state.checkpoint = cp.sha if cp is not None else None
        if cp is not None:
            await state.emit("checkpoint", commit=cp.sha, branch=cp.branch)
        else:
            await state.emit(
                "checkpoint_failed",
                reason="git unavailable, identity unset or commit failed",
            )
        bg = asyncio.create_task(
            self._run(state, prompt, project_dir, max_turns, autonomy, confirm_unrestricted, valid_attachments)
        )
        self._bg.add(bg)
        bg.add_done_callback(self._bg.discard)
        return task_id

    async def _run(
        self,
        state: TaskState,
        prompt: str,
        project_dir: Path,
        max_turns: int,
        autonomy: AutonomyMode,
        confirm_unrestricted: bool,
        attachments: list[str] | None,
    ) -> None:
        last_text = ""
        result_text, is_error, subtype = "", False, ""
        run_stats: dict[str, Any] = {}  # filled from ResultMessage for usage.db
        try:
            # The agent must stay on the gateway. Refuse if a subscription login would be used.
            verdict = await asyncio.to_thread(auth_probe.check, "free", gateway_env())
            if verdict["blocked"]:
                raise auth_probe.GuardBlocked(auth_probe.GUARD_MESSAGE)

            from claude_agent_sdk import ClaudeAgentOptions, ClaudeSDKClient

            cwd = workspace_root()
            model_setting = load_settings().agent.model
            extra = {} if model_setting == "auto" else {"model": model_setting}
            options = ClaudeAgentOptions(
                cwd=str(cwd),
                setting_sources=["user", "project"],  # user = gateway env, project = CLAUDE.md + skills
                allowed_tools=["Skill"],  # everything else goes through can_use_tool
                permission_mode=permission_mode_for(autonomy, confirm_unrestricted),
                max_turns=max_turns,
                can_use_tool=make_can_use_tool(
                    project_dir, cwd, self.broker, state.emit, state.task_id, autonomy
                ),
                env=gateway_env(),
                include_partial_messages=True,  # stream text/thinking deltas as they arrive
                **extra,
            )
            full_prompt = (
                f"You are working on the project in the folder projects/{project_dir.name}/ "
                f"(absolute path: {project_dir}). Create and edit files only inside that folder. "
                f"Follow CLAUDE.md and use the workspace skills when relevant.\n\nTask: {prompt}"
            )
            if attachments:
                full_prompt += "\n\nAttached files are in inputs/: " + ", ".join(attachments)
            turn = 0
            async with ClaudeSDKClient(options=options) as client:
                await client.query(full_prompt)
                async for message in client.receive_response():
                    kind = type(message).__name__
                    if kind == "StreamEvent":
                        # Partial deltas for the assistant message that is still being produced.
                        delta = _stream_delta(getattr(message, "event", None))
                        if delta is not None:
                            dtype, text = delta
                            await state.emit(dtype, turn=turn + 1, text=text)
                    elif kind == "AssistantMessage":
                        turn += 1
                        for block in getattr(message, "content", None) or []:
                            bname = type(block).__name__
                            if bname == "TextBlock" and getattr(block, "text", ""):
                                last_text = block.text
                                await state.emit("assistant_text", turn=turn, text=_clip(block.text))
                            elif bname == "ThinkingBlock":
                                text = getattr(block, "thinking", "") or getattr(block, "text", "")
                                if text:
                                    await state.emit("thinking", turn=turn, text=_clip(text))
                            elif bname == "ToolUseBlock":
                                await state.emit(
                                    "tool_use",
                                    turn=turn,
                                    tool_use_id=getattr(block, "id", ""),
                                    tool_name=getattr(block, "name", ""),
                                    tool_input=_clip_input(getattr(block, "input", {})),
                                )
                    elif kind == "UserMessage":
                        content = getattr(message, "content", None)
                        for block in content if isinstance(content, list) else []:
                            if type(block).__name__ == "ToolResultBlock":
                                await state.emit(
                                    "tool_result",
                                    tool_use_id=getattr(block, "tool_use_id", ""),
                                    output=_clip(getattr(block, "content", "")),
                                    is_error=bool(getattr(block, "is_error", False)),
                                )
                    elif kind == "ResultMessage":
                        result_text = str(getattr(message, "result", "") or "")
                        is_error = bool(getattr(message, "is_error", False))
                        subtype = str(getattr(message, "subtype", "") or "")
                        run_stats = {
                            "subtype": subtype,
                            "num_turns": getattr(message, "num_turns", 0) or 0,
                            "usage": getattr(message, "usage", None),
                            "model_usage": getattr(message, "model_usage", None),
                            "permission_denials": getattr(message, "permission_denials", None),
                            "session_id": getattr(message, "session_id", None),
                        }

            if subtype == "error_max_turns":
                await state.finish("failed", error=f"Reached the turn limit ({max_turns}). Send a follow-up task to continue.")
            elif is_error:
                await state.finish("failed", error=_clip(result_text or subtype or "agent error", 500))
            else:
                await state.finish("completed", output=_clip(result_text or last_text or "Task completed.", 8000))
        except asyncio.CancelledError:
            await state.finish("failed", error="cancelled")
            raise
        except Exception as exc:  # report, never crash the server
            logger.exception("task %s failed", state.task_id)
            await state.finish("failed", error=_clip(f"{type(exc).__name__}: {exc}", 500))
        finally:
            self.broker.cancel_task(state.task_id)
            self._record_usage(state, project_dir, autonomy, prompt, run_stats)

    def _record_usage(self, state, project_dir, autonomy, prompt, stats) -> None:
        """Write this run to usage.db. Never raises."""
        try:
            status = state.status
            if stats.get("subtype") == "error_max_turns":
                status = "limit"
            elif state.error == "cancelled":
                status = "cancelled"
            row = build_run_row(
                task_id=state.task_id,
                project=project_dir.name,
                title=prompt,
                autonomy=getattr(autonomy, "value", str(autonomy)),
                started_at=state.created,
                status=status,
                num_turns=stats.get("num_turns", 0),
                usage=stats.get("usage"),
                model_usage=stats.get("model_usage"),
                permission_denials=stats.get("permission_denials"),
                checkpoint_sha=state.checkpoint,
                session_id=stats.get("session_id"),
            )
            record_run(row)
        except Exception as exc:  # usage logging must never break a task
            logger.warning("usage recording skipped: %s", exc)

    async def shutdown(self) -> None:
        for bg in list(self._bg):
            bg.cancel()
        await asyncio.gather(*self._bg, return_exceptions=True)


agent_runner = AgentRunner()

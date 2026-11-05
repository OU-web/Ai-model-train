"""G0 coding-agent integration.

This wraps the existing Claude Agent SDK ``query`` helper.  It deliberately
preserves the working configuration from ``src/smoke_test.py``:

- ``max_turns=1``  -> one-shot task, no interactive loop
- ``allowed_tools=[]`` -> the agent cannot touch the filesystem by default

We do NOT change the provider or model here.  The SDK resolves its own
configuration from the environment (``ANTHROPIC_BASE_URL`` etc.); the GUI
only reports what is active.
"""
from __future__ import annotations

import asyncio
import logging
import uuid
from typing import AsyncIterator, Optional

from app.models.schemas import AgentStatusResponse, CodingAgentTaskResponse, TaskStatus

logger = logging.getLogger(__name__)

try:
    from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage  # type: ignore
    _SDK_AVAILABLE = True
except Exception as exc:  # pragma: no cover - exercised in tests via monkeypatch
    query = None  # type: ignore
    ClaudeAgentOptions = None  # type: ignore
    ResultMessage = None  # type: ignore
    _SDK_AVAILABLE = False
    logger.warning("claude_agent_sdk unavailable: %s", exc)


class CodingAgentService:
    """Runs one-shot coding tasks through the G0 SDK.

    Tasks run in their own asyncio task so the backend stays responsive.  The
    service is intentionally minimal: it submits a prompt and collects the
    final result text.  Provider / model / tool configuration is untouched.
    """

    def __init__(self) -> None:
        self._active_tasks: dict[str, asyncio.Task] = {}
        self._results: dict[str, CodingAgentTaskResponse] = {}
        self._lock = asyncio.Lock()

    @property
    def sdk_available(self) -> bool:
        return _SDK_AVAILABLE

    def status(self) -> AgentStatusResponse:
        return AgentStatusResponse(
            provider="claude-agent-sdk",
            model=None,  # SDK resolves from env; we do not override
            available=_SDK_AVAILABLE,
            error=None if _SDK_AVAILABLE else "claude_agent_sdk not importable",
            active_tasks=len(self._active_tasks),
        )

    async def submit_task(self, prompt: str, project: Optional[str] = None,
                          max_turns: int = 1) -> str:
        task_id = uuid.uuid4().hex[:12]
        async with self._lock:
            task = asyncio.create_task(self._run_task(task_id, prompt, project, max_turns))
            self._active_tasks[task_id] = task
        return task_id

    async def _run_task(self, task_id: str, prompt: str,
                        project: Optional[str], max_turns: int) -> None:
        try:
            if not _SDK_AVAILABLE:
                self._results[task_id] = CodingAgentTaskResponse(
                    task_id=task_id, status=TaskStatus.FAILED,
                    error="claude_agent_sdk not importable",
                )
                return

            full_prompt = prompt
            if project:
                full_prompt = f"Project context: {project}\n\n{prompt}"

            options = ClaudeAgentOptions(max_turns=max_turns, allowed_tools=[])
            output_parts: list[str] = []

            async for message in query(prompt=full_prompt, options=options):
                if ResultMessage is not None and isinstance(message, ResultMessage):
                    if message.result:
                        output_parts.append(str(message.result))
                else:
                    # Stream assistant text blocks so the UI shows progress.
                    text = getattr(message, "text", None)
                    if text:
                        output_parts.append(str(text))

            self._results[task_id] = CodingAgentTaskResponse(
                task_id=task_id,
                status=TaskStatus.COMPLETED,
                output="".join(output_parts).strip(),
            )
        except Exception as exc:
            logger.exception("coding agent task %s failed", task_id)
            self._results[task_id] = CodingAgentTaskResponse(
                task_id=task_id, status=TaskStatus.FAILED, error=str(exc),
            )
        finally:
            async with self._lock:
                self._active_tasks.pop(task_id, None)

    async def get_task(self, task_id: str) -> CodingAgentTaskResponse:
        resp = self._results.get(task_id)
        if resp is not None:
            return resp
        if task_id in self._active_tasks:
            return CodingAgentTaskResponse(task_id=task_id, status=TaskStatus.RUNNING)
        return CodingAgentTaskResponse(
            task_id=task_id, status=TaskStatus.FAILED, error="unknown task id"
        )

    async def shutdown(self) -> None:
        async with self._lock:
            for task in self._active_tasks.values():
                task.cancel()
            self._active_tasks.clear()


coding_agent = CodingAgentService()
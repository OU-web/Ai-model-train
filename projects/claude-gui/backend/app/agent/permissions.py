"""Permission decisions for the coding agent.

The SDK calls ``can_use_tool(tool_name, tool_input, context)`` whenever a tool
call would otherwise prompt the user.  Our policy:

- Read / Glob / Grep / LS -> allowed only when every path in the input is
  inside the project.  Any path outside the project is denied, and any
  filename starting with ``.env`` is denied outright (secrets must never be
  read by the agent).
- Write / Edit / NotebookEdit -> allowed only when the target path is inside
  the project; otherwise denied with a reason.
- Bash -> never auto-approved.  An approval request is pushed to the task's
  queue and the callback waits for the user.
- Anything else -> denied.

Approvals are keyed by ``tool_use_id`` and owned by the task: a callback for a
cancelled task resolves to deny instead of hanging forever.
"""
from __future__ import annotations

import asyncio
import logging
from typing import Any

from app.agent.paths import project_path

logger = logging.getLogger(__name__)

# Tools that are read-only but still restricted to in-project paths.
READ_TOOLS = frozenset({"Read", "Glob", "Grep", "LS"})

# Tools that write files; allowed only inside the project.
WRITE_TOOLS = frozenset({"Write", "Edit", "NotebookEdit"})

# Filenames the agent may never touch, whatever the path.
DENIED_FILE_NAMES = frozenset({".env", ".env.*"})


def _is_denied_filename(raw: str) -> bool:
    name = raw.rsplit("/", 1)[-1].rsplit("\\", 1)[-1]
    if name in DENIED_FILE_NAMES:
        return True
    return name.startswith(".env")


def _check_paths(project_name: str, paths: list[str]) -> str | None:
    """Return a denial reason if any path escapes the project or is a secret."""
    for raw in paths:
        if not raw:
            continue
        if _is_denied_filename(raw):
            return f"access to {raw!r} is denied by claude-gui policy"
        try:
            project_path(project_name, raw)
        except (ValueError, PermissionError) as exc:
            return f"{raw!r} is outside project {project_name!r}: {exc}"
    return None


def make_can_use_tool(
    project_name: str,
    approval_queue: asyncio.Queue,
    task_id: str,
    default_deny_message: str = "Tool not permitted by claude-gui policy",
):
    """Build the ``can_use_tool`` callback for one task.

    ``approval_queue`` is where Bash requests are placed; the runner drains it
    and relays approvals back through per-request events.
    """
    pending: dict[str, asyncio.Event] = {}
    results: dict[str, Any] = {}

    async def can_use_tool(
        tool_name: str, tool_input: dict[str, Any], context
    ) -> Any:
        from claude_agent_sdk import PermissionResultAllow, PermissionResultDeny

        if tool_name in READ_TOOLS:
            paths = _extract_paths(tool_name, tool_input)
            reason = _check_paths(project_name, paths) if paths else None
            if reason:
                return PermissionResultDeny(message=reason)
            return PermissionResultAllow()

        if tool_name in WRITE_TOOLS:
            file_path = tool_input.get("file_path") or tool_input.get("path")
            if not file_path:
                return PermissionResultDeny(
                    message=f"{tool_name} rejected: no file path provided"
                )
            if _is_denied_filename(str(file_path)):
                return PermissionResultDeny(
                    message=f"{tool_name} rejected: access to {file_path!r} is denied"
                )
            try:
                project_path(project_name, file_path)
            except (ValueError, PermissionError) as exc:
                return PermissionResultDeny(message=f"{tool_name} rejected: {exc}")
            return PermissionResultAllow()

        if tool_name == "Bash":
            command = str(tool_input.get("command", "")).strip()
            tool_use_id = getattr(context, "tool_use_id", None) or ""
            event = asyncio.Event()
            pending[tool_use_id] = event
            await approval_queue.put(
                {
                    "task_id": task_id,
                    "tool_use_id": tool_use_id,
                    "tool": "Bash",
                    "command": command,
                    "timeout_seconds": 120,
                }
            )
            try:
                await asyncio.wait_for(event.wait(), timeout=120)
            except asyncio.TimeoutError:
                results[tool_use_id] = "deny"
                return PermissionResultDeny(
                    message="Bash approval timed out after 120s"
                )
            decision = results.pop(tool_use_id, "deny")
            if decision == "allow":
                return PermissionResultAllow()
            return PermissionResultDeny(
                message=results.get(tool_use_id + ":msg", "Bash command denied by user")
            )

        return PermissionResultDeny(message=default_deny_message)

    return can_use_tool, pending, results


def _extract_paths(tool_name: str, tool_input: dict[str, Any]) -> list[str]:
    """Pull every path-like field out of a tool input."""
    paths: list[str] = []
    if tool_name == "Read":
        paths.extend(_as_list(tool_input.get("file_path")))
        paths.extend(_as_list(tool_input.get("path")))
    elif tool_name == "Glob":
        paths.extend(_as_list(tool_input.get("pattern")))
        paths.extend(_as_list(tool_input.get("path")))
    elif tool_name == "Grep":
        paths.extend(_as_list(tool_input.get("path")))
        paths.extend(_as_list(tool_input.get("glob")))
    elif tool_name == "LS":
        paths.extend(_as_list(tool_input.get("path")))
    return [str(p) for p in paths if p]


def _as_list(value: Any) -> list[Any]:
    if value is None:
        return []
    if isinstance(value, (list, tuple)):
        return list(value)
    return [value]
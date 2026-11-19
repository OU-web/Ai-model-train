"""Permission decisions for the coding agent.

``decide`` is a pure function (easy to test). ``make_can_use_tool`` wraps it
in the callback the Claude Agent SDK calls for tools that are not already
approved by settings rules.

Policy
- Skill: allowed.
- Read / Glob / Grep / LS / Write / Edit / MultiEdit / NotebookEdit: allowed only
  for paths inside the project; ``.env`` files are never allowed.
- Glob / Grep / LS must name an explicit path (no searching the whole workspace),
  and are refused while the project contains .env files.
- Bash: never auto-approved in ``ask`` mode; the GUI must approve each command.
  In ``auto`` mode it runs without asking but a deny-list blocks destructive or
  exfiltrating commands and paths outside the project.  In ``unrestricted``
  mode everything is allowed.
- Everything else (web, subagents, MCP, ...): denied.

Autonomy modes (ROADMAP M6)
- ask: approval prompts for Bash (today's behaviour).
- auto: no prompts, edits only inside the project; Bash runs without asking but
  the deny-list below blocks recursive delete, format/disk tools, registry
  edits, shutdown, encoded PowerShell, download-and-run pipes, network access
  to non-local hosts and ``git push``.
- unrestricted: nothing is blocked (the SDK runs in ``bypassPermissions``).
"""
from __future__ import annotations

import asyncio
import logging
import os
import re
import uuid
from pathlib import Path
from typing import Any, Awaitable, Callable

from app.agent.paths import is_inside, is_secret_path
from app.agent.autonomy import AutonomyMode
from app.agent.denylist import check_bash

logger = logging.getLogger(__name__)

ALLOW, ASK, DENY = "allow", "ask", "deny"

SAFE_TOOLS = frozenset({"Skill"})
SEARCH_TOOLS = frozenset({"Glob", "Grep", "LS"})
READ_TOOLS = frozenset({"Read", "NotebookRead"}) | SEARCH_TOOLS
WRITE_TOOLS = frozenset({"Write", "Edit", "MultiEdit", "NotebookEdit"})

APPROVAL_TIMEOUT_S = 300.0
_SKIP_DIRS = frozenset({"node_modules", ".git", ".venv", "__pycache__", "dist"})

Emit = Callable[..., Awaitable[None]]


def has_env_files(project: Path) -> bool:
    """True if any secret-style file (.env, .env.local...) exists in the project."""
    for _root, dirs, files in os.walk(project):
        dirs[:] = [d for d in dirs if d not in _SKIP_DIRS]
        if any(is_secret_path(f) for f in files):
            return True
    return False


def _as_strs(value: Any) -> list[str]:
    if value is None or value == "":
        return []
    if isinstance(value, (list, tuple)):
        return [str(v) for v in value if v not in (None, "")]
    return [str(value)]


def extract(tool_name: str, tool_input: dict[str, Any]) -> tuple[list[str], list[str]]:
    """Return (paths, patterns) found in a tool input."""
    ti = tool_input or {}
    if tool_name in ("Read", "NotebookRead"):
        return _as_strs(ti.get("file_path")) + _as_strs(ti.get("notebook_path")), []
    if tool_name in ("Write", "Edit", "MultiEdit"):
        return _as_strs(ti.get("file_path")), []
    if tool_name == "NotebookEdit":
        return _as_strs(ti.get("notebook_path")), []
    if tool_name == "Glob":
        return _as_strs(ti.get("path")), _as_strs(ti.get("pattern"))
    if tool_name == "Grep":
        return _as_strs(ti.get("path")), _as_strs(ti.get("glob"))
    if tool_name == "LS":
        return _as_strs(ti.get("path")), []
    return [], []


def _pattern_ok(project: Path, pattern: str) -> bool:
    """Glob patterns may not climb out (``..``) or point at absolute paths outside."""
    if ".." in re.split(r"[\\/]+", pattern):
        return False
    absolute = (
        os.path.isabs(pattern)
        or pattern[:1] in ("/", "\\")
        or re.match(r"^[A-Za-z]:", pattern) is not None
    )
    if not absolute:
        return True
    m = re.search(r"[*?\[{]", pattern)
    prefix = pattern if not m else re.sub(r"[^\\/]*$", "", pattern[: m.start()])
    return is_inside(project, prefix or ".", base=project)


def decide(
    tool_name: str,
    tool_input: dict[str, Any],
    project: Path,
    cwd: Path,
    env_files: bool = False,
    autonomy: AutonomyMode = AutonomyMode.ASK,
) -> tuple[str, str]:
    """Return (verdict, reason) where verdict is allow, ask or deny.

    ``ask`` = today's behaviour: Bash needs approval.
    ``auto`` = Bash runs without asking when the deny-list allows it, otherwise
    denied with the reason; reads and edits stay limited to the project.
    ``unrestricted`` = allow everything.
    """
    hint = f"use paths inside projects/{project.name}/"

    if tool_name in SAFE_TOOLS:
        return ALLOW, ""
    if autonomy == AutonomyMode.UNRESTRICTED:
        return ALLOW, ""
    if tool_name == "Bash":
        if autonomy == AutonomyMode.AUTO:
            allowed, reason = check_bash(
                str((tool_input or {}).get("command", "")), project
            )
            if allowed:
                return ALLOW, ""
            return DENY, reason
        return ASK, "Bash needs approval"
    if tool_name not in READ_TOOLS and tool_name not in WRITE_TOOLS:
        return DENY, f"tool {tool_name} is not allowed"

    paths, patterns = extract(tool_name, tool_input)
    if not paths:
        if tool_name in SEARCH_TOOLS:
            return DENY, f"{tool_name} needs an explicit path; {hint}"
        return DENY, f"{tool_name} was given no file path"

    for raw in paths:
        if is_secret_path(raw):
            return DENY, f"access to {raw!r} is blocked (secret file)"
        if not is_inside(project, raw, base=cwd):
            return DENY, f"{raw!r} is outside the project; {hint}"
    for pat in patterns:
        if not _pattern_ok(project, pat):
            return DENY, f"pattern {pat!r} leaves the project; {hint}"
    if tool_name in SEARCH_TOOLS and env_files:
        return DENY, "this project contains .env files; keep secrets in the workspace .env instead"
    return ALLOW, ""


class ApprovalBroker:
    """Holds pending Bash approvals until the GUI answers them."""

    def __init__(self) -> None:
        self._pending: dict[str, tuple[str, asyncio.Future]] = {}

    def create(self, task_id: str, tool_use_id: str) -> asyncio.Future:
        fut = asyncio.get_running_loop().create_future()
        self._pending[tool_use_id] = (task_id, fut)
        return fut

    def resolve(self, task_id: str, tool_use_id: str, allow: bool) -> bool:
        item = self._pending.get(tool_use_id)
        if item is None or item[0] != task_id or item[1].done():
            return False
        item[1].set_result(bool(allow))
        return True

    def discard(self, tool_use_id: str) -> None:
        self._pending.pop(tool_use_id, None)

    def cancel_task(self, task_id: str) -> None:
        """Deny everything still pending for a finished or cancelled task."""
        for tool_use_id, (tid, fut) in list(self._pending.items()):
            if tid == task_id and not fut.done():
                fut.set_result(False)
            if tid == task_id:
                self._pending.pop(tool_use_id, None)


def make_can_use_tool(
    project: Path,
    cwd: Path,
    broker: ApprovalBroker,
    emit: Emit,
    task_id: str,
    autonomy: AutonomyMode = AutonomyMode.ASK,
):
    """Build the ``can_use_tool`` callback for one task."""
    env_files = has_env_files(project)

    async def can_use_tool(tool_name: str, tool_input: dict[str, Any], context: Any) -> Any:
        from claude_agent_sdk import PermissionResultAllow, PermissionResultDeny

        verdict, reason = decide(tool_name, tool_input, project, cwd, env_files, autonomy)
        if verdict == ALLOW:
            return PermissionResultAllow()
        if verdict == DENY:
            await emit("tool_denied", tool_name=tool_name, reason=reason)
            return PermissionResultDeny(message=reason)

        tool_use_id = getattr(context, "tool_use_id", None) or uuid.uuid4().hex
        fut = broker.create(task_id, tool_use_id)
        await emit(
            "approval_request",
            tool_use_id=tool_use_id,
            tool_name=tool_name,
            command=str((tool_input or {}).get("command", ""))[:2000],
            description=str((tool_input or {}).get("description", ""))[:500],
        )
        try:
            allowed = await asyncio.wait_for(fut, timeout=APPROVAL_TIMEOUT_S)
        except asyncio.TimeoutError:
            allowed = False
        finally:
            broker.discard(tool_use_id)
        if allowed:
            return PermissionResultAllow()
        return PermissionResultDeny(message="The user did not approve this command.")

    return can_use_tool

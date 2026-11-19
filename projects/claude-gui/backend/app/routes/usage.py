"""Usage and host routes: dashboard, Jarvis model unload, Claude Code launch, settings status.

Every dashboard part is isolated: a part that fails returns ``{"error": "<ExceptionType>"}``
instead of a 500, so one broken source never blanks the whole page. Error text is
the exception class name only, so paths and raw output never reach the browser.
"""
from __future__ import annotations

import asyncio
import json
import logging
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Callable, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.agent.paths import resolve_project
from app.agent.runner import gateway_env
from app.services import metrics
from app.services.ollama_client import OllamaError, ollama_client
from app.settings_store import load_settings
from app.usage import auth_probe, claude_status, db, gateway
from app.usage import ollama as usage_ollama
from app.usage import system

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["usage"])

RANGE_DAYS: dict[str, int] = {"today": 1, "7d": 7, "30d": 30}
RangeName = Literal["today", "7d", "30d"]
LAUNCH_COMMANDS: dict[str, str] = {"pro": "claude-pro", "free": "claude"}


def _section(fn: Callable[[], Any]) -> Any:
    """Run one dashboard source. On any failure return ``{"error": <class name>}``."""
    try:
        return fn()
    except Exception as exc:  # one broken source must not blank the page
        logger.warning("dashboard part failed: %s", type(exc).__name__)
        return {"error": type(exc).__name__}


# ------------------------------------------------------------------
# Dashboard
# ------------------------------------------------------------------

@router.get("/dashboard")
async def dashboard(range_: RangeName = Query(default="today", alias="range")) -> dict:
    days = RANGE_DAYS[range_]
    since = time.time() - days * 86400
    settings = await asyncio.to_thread(_section, load_settings)

    claude = await asyncio.to_thread(_section, lambda: claude_status.read_all(since=since))
    if isinstance(claude, dict) and "error" not in claude:
        claude_pro, pro_sessions = claude["pro"], claude["pro_sessions"]
    else:
        claude_pro = pro_sessions = claude

    freellmapi = await asyncio.to_thread(
        _section, lambda: gateway.gateway_status(settings if not isinstance(settings, dict) else None))

    def _jarvis() -> dict:
        return {
            "loaded_models": _section(usage_ollama.loaded_models),
            "output_tokens_per_day": _section(
                lambda: db.per_day("jarvis_replies", "output_tokens", days)),
        }

    jarvis = await asyncio.to_thread(_section, _jarvis)

    def _pc() -> dict:
        return {**metrics.collect().model_dump(), **system.host_extras()}

    pc = await asyncio.to_thread(_section, _pc)

    def _spend() -> dict:
        usage = settings.usage if not isinstance(settings, dict) else None
        sessions_value = pro_sessions.get("est_api_value_usd") if isinstance(pro_sessions, dict) else None
        return {
            "agent_output_tokens_per_day": db.per_day("agent_runs", "output_tokens", days),
            "pro_sessions_est_api_value_usd": sessions_value,
            "calling_budget_inr": usage.calling_budget_inr if usage else None,
            "pro_price_inr": usage.pro_price_inr if usage else None,
        }

    spend = await asyncio.to_thread(_section, _spend)
    recent_runs = await asyncio.to_thread(_section, lambda: db.recent_agent_runs(10))

    return {
        "range": range_,
        "generated_at": time.time(),
        "claude_pro": claude_pro,
        "freellmapi": freellmapi,
        "jarvis": jarvis,
        "pc": pc,
        "spend": spend,
        "recent_runs": recent_runs,
        "pro_sessions": pro_sessions,
    }


# ------------------------------------------------------------------
# Jarvis: unload a model from VRAM
# ------------------------------------------------------------------

class UnloadRequest(BaseModel):
    model: str = Field(min_length=1, max_length=80)


@router.post("/jarvis/unload")
async def unload_model(req: UnloadRequest) -> dict:
    try:
        ok = await asyncio.to_thread(usage_ollama.unload, req.model)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except usage_ollama.OllamaUnavailable:
        raise HTTPException(status_code=503, detail="Ollama is unreachable")
    if not ok:
        raise HTTPException(status_code=502, detail="Ollama did not accept the unload")
    return {"status": "unloaded", "model": req.model}


# ------------------------------------------------------------------
# Launch Claude Code in a new Windows console
# ------------------------------------------------------------------

class LaunchRequest(BaseModel):
    project: str = Field(min_length=1, max_length=64)
    account: Literal["pro", "free"]


def _is_windows() -> bool:
    return sys.platform == "win32"


def build_launch_args(project_dir: Path, account: str) -> list[str]:
    """Argument list for ``cmd.exe``: open a console in ``project_dir`` and run the account's command.

    Passed to Popen as a list (never shell=True). The directory comes from
    ``resolve_project`` and the command from a fixed table.
    """
    command = LAUNCH_COMMANDS[account]
    return ["cmd.exe", "/c", "start", "", "/D", str(project_dir), "cmd.exe", "/k", command]


@router.post("/launch/claude-code")
async def launch_claude_code(req: LaunchRequest) -> dict:
    if not _is_windows():
        raise HTTPException(status_code=501, detail="launching a console is only supported on Windows")
    try:
        project_dir = resolve_project(req.project)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    args = build_launch_args(project_dir, req.account)
    try:
        subprocess.Popen(args)
    except OSError:
        raise HTTPException(status_code=500, detail="could not open the console")
    return {"status": "launched", "project": req.project, "account": req.account}


# ------------------------------------------------------------------
# Settings status: auth methods, bridge freshness, Ollama models
# ------------------------------------------------------------------

_PROBE_REASONS = frozenset({"probe_failed", "not_logged_in"})


def _probe_view(result: dict) -> dict:
    """Only the auth method and state. Never raw CLI output, paths or account details."""
    method = result.get("authMethod")
    return {
        "profile": result.get("profile"),
        "status": result.get("status"),
        "authMethod": method if isinstance(method, str) else None,
        "reason": result.get("reason") if result.get("reason") in _PROBE_REASONS else None,
        "exit_code": result.get("exit_code"),
        "blocked": bool(result.get("blocked")),
    }


def _bridge_status() -> dict:
    path = claude_status.default_data_dir() / "claude_status.json"
    if not path.exists():
        return {"installed": False, "updated_at": None}
    updated = None
    try:
        snapshot = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(snapshot, dict) and isinstance(snapshot.get("updated_at"), (int, float)):
            updated = float(snapshot["updated_at"])
    except (OSError, ValueError):
        pass
    if updated is None:
        try:
            updated = path.stat().st_mtime
        except OSError:
            updated = None
    return {"installed": True, "updated_at": updated}


@router.get("/settings/status")
async def settings_status() -> dict:
    pro = await asyncio.to_thread(auth_probe.check, "pro")
    free = await asyncio.to_thread(auth_probe.check, "free", gateway_env())
    try:
        models = await ollama_client.list_models()
        names = [m["name"] for m in models if isinstance(m, dict) and isinstance(m.get("name"), str)]
        ollama_models, ollama_error = names, None
    except OllamaError:
        ollama_models, ollama_error = [], "unreachable"
    except Exception as exc:  # never fail the status page
        logger.warning("ollama status failed: %s", type(exc).__name__)
        ollama_models, ollama_error = [], "unreachable"
    return {
        "pro": _probe_view(pro),
        "free": _probe_view(free),
        "bridge": _bridge_status(),
        "ollama_models": ollama_models,
        "ollama_error": ollama_error,
    }

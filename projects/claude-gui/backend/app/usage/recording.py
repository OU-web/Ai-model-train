"""Turn finished agent runs into rows for usage.db.

Token key names: the SDK's ``ResultMessage.usage`` is an untyped dict, passed
through from the CLI. We read the snake_case API names first and fall back to
the camelCase ``ModelUsage`` names. Missing keys count as zero.
"""
from __future__ import annotations

import logging
import time
from typing import Any

from app.usage import db

logger = logging.getLogger(__name__)

_INPUT = ("input_tokens", "inputTokens")
_OUTPUT = ("output_tokens", "outputTokens")
_CACHE_READ = ("cache_read_input_tokens", "cacheReadInputTokens")
_CACHE_WRITE = ("cache_creation_input_tokens", "cacheCreationInputTokens")


def _pick(source: dict[str, Any] | None, keys: tuple[str, ...]) -> int:
    if not isinstance(source, dict):
        return 0
    for key in keys:
        value = source.get(key)
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            return int(value)
    return 0


def token_totals(usage: dict[str, Any] | None, model_usage: dict[str, Any] | None = None) -> dict[str, int]:
    """Totals from ``usage``; if that is empty, sum over ``model_usage``."""
    totals = {"input_tokens": 0, "output_tokens": 0, "cache_read_tokens": 0, "cache_write_tokens": 0}
    sources = [usage] if isinstance(usage, dict) and usage else []
    if not sources and isinstance(model_usage, dict):
        sources = [v for v in model_usage.values() if isinstance(v, dict)]
    for src in sources:
        totals["input_tokens"] += _pick(src, _INPUT)
        totals["output_tokens"] += _pick(src, _OUTPUT)
        totals["cache_read_tokens"] += _pick(src, _CACHE_READ)
        totals["cache_write_tokens"] += _pick(src, _CACHE_WRITE)
    return totals


def build_run_row(
    *,
    task_id: str,
    project: str,
    title: str,
    autonomy: str,
    started_at: float,
    status: str,
    num_turns: int = 0,
    usage: dict[str, Any] | None = None,
    model_usage: dict[str, Any] | None = None,
    permission_denials: list[Any] | None = None,
    checkpoint_sha: str | None = None,
    session_id: str | None = None,
    ended_at: float | None = None,
) -> dict[str, Any]:
    row: dict[str, Any] = {
        "task_id": task_id,
        "session_id": session_id,
        "project": project,
        "title": title[:200],
        "autonomy": autonomy,
        "started_at": started_at,
        "ended_at": ended_at if ended_at is not None else time.time(),
        "status": status,
        "num_turns": int(num_turns or 0),
        "denials": len(permission_denials or []),
        "checkpoint_sha": checkpoint_sha,
    }
    row.update(token_totals(usage, model_usage))
    return row


def record_run(row: dict[str, Any], path=None) -> bool:
    """Write one run row. Never raises: usage logging must not break a task."""
    try:
        db.record_agent_run(row, path)
        return True
    except Exception as exc:  # pragma: no cover - defensive
        logger.warning("usage record failed for %s: %s", row.get("task_id"), exc)
        return False


def record_jarvis(model: str, prompt_tokens: int, output_tokens: int,
                  eval_duration_ns: int, path=None) -> bool:
    """Write one Jarvis reply row. Never raises. Ollama reports durations in ns."""
    try:
        db.record_jarvis_reply(model, prompt_tokens, output_tokens,
                               eval_ms=eval_duration_ns / 1_000_000, path=path)
        return True
    except Exception as exc:  # pragma: no cover - defensive
        logger.warning("jarvis usage record failed: %s", exc)
        return False

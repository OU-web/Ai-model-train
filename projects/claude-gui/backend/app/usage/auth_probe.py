"""Find out which Claude login a run would use, before the run starts.

The GUI agent must stay on the FreeLLMAPI gateway. ``claude auth status`` is
read-only and prints JSON. We keep only ``authMethod``, ``configDirectory`` and
the exit code. Raw output is never stored, logged or returned.

A probe that fails (no ``claude`` on PATH, timeout, bad JSON) reports
``status: "unknown"`` and does not block. Only a confirmed subscription login
(``claude.ai`` or ``oauth_token``) blocks a run.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import threading
import time
from pathlib import Path
from typing import Any, Mapping, Optional

PROBE_TIMEOUT_S = 10
CACHE_TTL_S = 600
SUBSCRIPTION_METHODS = frozenset({"claude.ai", "oauth_token"})
GUARD_MESSAGE = (
    "The GUI agent would use your Claude Pro login. It stays on FreeLLMAPI on purpose; "
    "check that plain claude still points at FreeLLMAPI."
)

_PROFILES = ("pro", "free")
_cache: dict[str, tuple[float, dict[str, Any]]] = {}
_lock = threading.Lock()


class GuardBlocked(RuntimeError):
    """A run was refused because a subscription login would be used."""


def pro_config_dir() -> Path:
    return Path.home() / ".claude-pro"


def build_env(profile: str, extra_env: Optional[Mapping[str, str]] = None) -> dict[str, str]:
    """Environment for the probe. ANTHROPIC_* from the parent is dropped on purpose.

    ``pro`` points at the Pro config folder. ``free`` uses the gateway values the
    caller passes in (the runner passes ``gateway_env()``).
    """
    if profile not in _PROFILES:
        raise ValueError(f"unknown profile: {profile}")
    env = {
        k: v for k, v in os.environ.items()
        if not k.startswith("ANTHROPIC_") and k != "CLAUDE_CONFIG_DIR"
    }
    if profile == "pro":
        env["CLAUDE_CONFIG_DIR"] = str(pro_config_dir())
    else:
        env.update(extra_env or {})
    return env


def _run_cli(env: dict[str, str]) -> Optional[tuple[int, str]]:
    """Run ``claude auth status``. Returns (exit_code, stdout) or None if it cannot run."""
    exe = shutil.which("claude")
    if exe is None:
        return None
    try:
        proc = subprocess.run(
            [exe, "auth", "status"],
            env=env,
            capture_output=True,
            text=True,
            timeout=PROBE_TIMEOUT_S,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    return proc.returncode, proc.stdout or ""


def _parse(profile: str, result: Optional[tuple[int, str]]) -> dict[str, Any]:
    def unknown(reason: str, code: Optional[int] = None) -> dict[str, Any]:
        # reason: "probe_failed" (could not run or read the CLI) or "not_logged_in".
        return {
            "profile": profile, "status": "unknown", "reason": reason, "authMethod": None,
            "configDirectory": None, "exit_code": code, "blocked": False,
        }

    if result is None:
        return unknown("probe_failed")
    code, out = result
    try:
        data = json.loads(out)
    except ValueError:
        return unknown("probe_failed", code)
    if not isinstance(data, dict) or not isinstance(data.get("authMethod"), str):
        return unknown("probe_failed", code)
    method = data["authMethod"]
    # "none" / empty means the CLI is not logged in, not a login method.
    if not method.strip() or method.strip().lower() == "none":
        return unknown("not_logged_in", code)
    config = data.get("configDirectory")
    return {
        "profile": profile,
        "status": "ok",
        "reason": None,
        "authMethod": method,
        "configDirectory": config if isinstance(config, str) else None,
        "exit_code": code,
        "blocked": method in SUBSCRIPTION_METHODS,
    }


def check(profile: str, extra_env: Optional[Mapping[str, str]] = None) -> dict[str, Any]:
    """Probe one profile. Cached per profile for CACHE_TTL_S. Never raises."""
    now = time.monotonic()
    with _lock:
        hit = _cache.get(profile)
        if hit is not None and now - hit[0] < CACHE_TTL_S:
            return dict(hit[1])
    try:
        result = _parse(profile, _run_cli(build_env(profile, extra_env)))
    except Exception:  # fail soft: a broken probe must not block work
        result = _parse(profile, None)
    with _lock:
        _cache[profile] = (now, result)
    return dict(result)


def clear_cache() -> None:
    with _lock:
        _cache.clear()

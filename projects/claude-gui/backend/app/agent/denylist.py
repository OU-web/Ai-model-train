"""Denylist rules for Bash commands in auto mode.

In auto mode, Bash runs without asking unless blocked by these rules.
``check_bash(command, project_dir) -> (allowed: bool, reason: str)``.
"""
from __future__ import annotations

import re
from pathlib import Path

from app.agent.paths import is_inside, is_secret_path

_RECURSIVE_DELETE = re.compile(
    r"\b(rm\s+-[a-zA-Z0-9]*[rf][a-zA-Z0-9]*|del\s+/[a-zA-Z0-9/]*s|"
    r"rmdir\s+/[a-zA-Z0-9/]*s|remove-item\b.*-recurse)",
    re.I,
)
_DISK_TOOLS = re.compile(r"\b(format|diskpart|mkfs(\.[a-zA-Z0-9]+)?|dd)\b", re.I)
_REGISTRY_EDITS = re.compile(
    r"\b(reg\s+(add|delete)|set-itemproperty\b.*(hklm|hkcu):)", re.I
)
_SHUTDOWN = re.compile(r"\b(shutdown|reboot|restart-computer|init\s+[06])\b", re.I)
_HIDDEN_PS = re.compile(r"(-enc(odedcommand)?\b|-windowstyle\s+hidden\b)", re.I)
_DOWNLOAD_RUN = re.compile(
    r"(\||\b(iwr|curl|wget)\b.*\|\s*(sh|bash|zsh|iex|invoke-expression)\b|"
    r"\binvoke-expression\b)",
    re.I,
)
_GIT_FORCE_PUSH = re.compile(r"\bgit\s+push\b.*(--force|-f|\+[a-zA-Z0-9_/-]+)", re.I)

_NET_TOOLS = re.compile(
    r"\b(curl|wget|invoke-webrequest|iwr|invoke-restmethod|irm|"
    r"nc|ncat|netcat|ssh|scp|sftp|ftp)\b",
    re.I,
)
_URL_HOST_RE = re.compile(r"https?://([^/\"'\s<>]+)", re.I)
_HOST_TOKEN_RE = re.compile(r"(?<![\w.-])([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+)(?![\w.-])")
_LOCAL_HOSTS_RE = re.compile(r"^(localhost|127\.0\.0\.1|\[::1\]|::1)$", re.I)
_ENV_RE = re.compile(r"(^|[^\w])\.env([._a-zA-Z0-9-]*|$)", re.I)
_PATH_TOKEN = re.compile(
    r"""(?:"([^"]+)"|'([^']+)'|([A-Za-z]:[\\/][^\s;&|]+|/[^\s;&|]+|\.\.[\\/][^\s;&|]*))"""
)


def _check_network_target(command: str) -> tuple[bool, str]:
    if not _NET_TOOLS.search(command):
        return True, ""
    for match in _URL_HOST_RE.finditer(command):
        host = match.group(1).split(":")[0].lower()
        if not _LOCAL_HOSTS_RE.match(host):
            return False, f"network access to non-local host is blocked ({match.group(0)})"
    for match in _HOST_TOKEN_RE.finditer(command):
        host = match.group(1).lower()
        if _LOCAL_HOSTS_RE.match(host):
            continue
        return False, f"network access to non-local host is blocked ({host})"
    return True, ""


def check_bash(command: str, project_dir: Path) -> tuple[bool, str]:
    """Check if command is safe to run in auto mode."""
    cmd = command.strip()
    if not cmd:
        return False, "empty command"
    for part in re.split(r"\s*(?:\band\b|\bor\b|[;&|]+)\s*", cmd):
        part_clean = part.strip()
        if _ENV_RE.search(part_clean) and any(
            is_secret_path(m.group(0))
            for m in re.finditer(r"\.env[._a-zA-Z0-9-]*", part_clean, re.I)
        ):
            return False, "references to .env files are blocked"
    if _RECURSIVE_DELETE.search(cmd):
        return False, "recursive or forced deletion is blocked"
    if _DISK_TOOLS.search(cmd):
        return False, "disk partitioning and formatting tools are blocked"
    if _REGISTRY_EDITS.search(cmd):
        return False, "registry modifications are blocked"
    if _SHUTDOWN.search(cmd):
        return False, "system shutdown and restart commands are blocked"
    if _HIDDEN_PS.search(cmd):
        return False, "encoded or hidden PowerShell execution is blocked"
    if _DOWNLOAD_RUN.search(cmd):
        return False, "download-and-execute pipes are blocked"
    if _GIT_FORCE_PUSH.search(cmd):
        return False, "force pushing with git is blocked"
    ok_net, net_reason = _check_network_target(cmd)
    if not ok_net:
        return False, net_reason
    for match in _PATH_TOKEN.finditer(cmd):
        token = match.group(1) or match.group(2) or match.group(3) or ""
        if not token:
            continue
        if ".." in token or token.startswith(("/", "\\")) or re.match(r"^[A-Za-z]:", token):
            if is_secret_path(token):
                return False, f"access to {token!r} is blocked (secret file)"
            if not is_inside(project_dir, token, base=project_dir):
                return False, f"path {token!r} is outside the project"
    return True, ""
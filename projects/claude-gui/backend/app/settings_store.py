"""User-editable settings, stored as JSON in data/settings.json.

Every field has a range or pattern, and unknown keys are refused (extra="forbid").
No field may hold a secret: the tests fail if a field name suggests one.
Writes are atomic (temp file + os.replace). A missing or corrupt file loads the
defaults and is left alone until the next save.
"""
from __future__ import annotations

import json
import logging
import os
import tempfile
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.config import DATA_DIR

logger = logging.getLogger(__name__)

SETTINGS_PATH: Path = DATA_DIR / "settings.json"
_GATEWAY_HOSTS = frozenset({"127.0.0.1", "localhost"})


class AgentSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    model: str = Field(default="auto", pattern=r"^[A-Za-z0-9._:/-]{1,80}$")
    default_autonomy: Literal["ask", "auto", "unrestricted"] = "ask"
    max_turns: int = Field(default=40, ge=1, le=200)
    daily_run_cap: int = Field(default=100, ge=1, le=1000)
    checkpoint_skip_mb: int = Field(default=5, ge=1, le=100)


class JarvisSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    model: str = Field(default="qwen3:8b", pattern=r"^[A-Za-z0-9._:-]{1,80}$")
    context_length: int = Field(default=8192, ge=2048, le=32768)
    keep_alive_min: int = Field(default=5, ge=0, le=120)
    free_vram_for_resolve: bool = True


class UsageSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pro_price_inr: int | None = Field(default=None, ge=0, le=100000)
    calling_budget_inr: int = Field(default=300, ge=0, le=1000)
    warn_pct: int = Field(default=80, ge=50, le=100)
    history_days: int = Field(default=90, ge=7, le=365)


class AppSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    gateway_url: str = "http://127.0.0.1:31415"
    agent: AgentSettings = Field(default_factory=AgentSettings)
    jarvis: JarvisSettings = Field(default_factory=JarvisSettings)
    usage: UsageSettings = Field(default_factory=UsageSettings)

    @field_validator("gateway_url")
    @classmethod
    def _check_gateway(cls, value: str) -> str:
        value = value.strip().rstrip("/")
        try:
            parts = urlsplit(value)
            port = parts.port  # raises ValueError when out of range
        except ValueError as exc:
            raise ValueError(f"gateway_url is not a valid URL: {exc}") from exc
        if parts.scheme != "http":
            raise ValueError("gateway_url must use http")
        if (parts.hostname or "") not in _GATEWAY_HOSTS:
            raise ValueError("gateway_url host must be 127.0.0.1 or localhost")
        if port is None or not (1 <= port <= 65535):
            raise ValueError("gateway_url needs an explicit port between 1 and 65535")
        if parts.path not in ("", "/") or parts.query or parts.fragment:
            raise ValueError("gateway_url must be only scheme, host and port")
        return value


def load_settings(path: Path | None = None) -> AppSettings:
    """Return saved settings, or the defaults when the file is missing or invalid."""
    target = path or SETTINGS_PATH
    try:
        raw = json.loads(target.read_text(encoding="utf-8"))
        return AppSettings.model_validate(raw)
    except FileNotFoundError:
        return AppSettings()
    except Exception as exc:  # corrupt JSON or values out of range
        logger.warning("settings file ignored, using defaults: %s", type(exc).__name__)
        return AppSettings()


def save_settings(settings: AppSettings, path: Path | None = None) -> AppSettings:
    """Validate and write atomically. Returns what was saved."""
    target = path or SETTINGS_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    checked = AppSettings.model_validate(settings.model_dump())
    fd, tmp = tempfile.mkstemp(dir=str(target.parent), prefix=".settings-", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(checked.model_dump(), fh, indent=2)
            fh.write("\n")
        os.replace(tmp, target)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise
    return checked


def reset_settings(path: Path | None = None) -> AppSettings:
    return save_settings(AppSettings(), path)

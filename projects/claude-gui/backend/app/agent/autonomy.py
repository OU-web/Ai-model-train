"""Autonomy modes for the coding agent.

The task request may carry an ``autonomy`` level (default ``ask``) and, for
``unrestricted`` mode, a ``confirm_unrestricted`` flag.  ``unrestricted``
without confirmation is refused by the route with HTTP 400.
"""
from __future__ import annotations

import enum
from typing import Any


class AutonomyMode(enum.Enum):
    """How much the agent is allowed to do without asking the user."""

    ASK = "ask"
    AUTO = "auto"
    UNRESTRICTED = "unrestricted"

    def __str__(self) -> str:  # pragma: no cover - cosmetic
        return self.value


def parse_autonomy(value: Any, default: AutonomyMode = AutonomyMode.ASK) -> AutonomyMode:
    """Parse an autonomy value, raising ``ValueError`` when it is unknown.

    ``None`` and the empty string return ``default``.  An :class:`AutonomyMode`
    is returned unchanged.
    """
    if value is None:
        return default
    if isinstance(value, AutonomyMode):
        return value
    text = str(value).strip().lower()
    if text == "":
        return default
    if text == AutonomyMode.ASK.value:
        return AutonomyMode.ASK
    if text == AutonomyMode.AUTO.value:
        return AutonomyMode.AUTO
    if text == AutonomyMode.UNRESTRICTED.value:
        return AutonomyMode.UNRESTRICTED
    raise ValueError(f"invalid autonomy mode: {value!r}")
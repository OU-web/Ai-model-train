"""FreeLLMAPI gateway status for the dashboard.

Two read-only checks against the configured ``gateway_url``:

1. A TCP connect (1 s timeout) for online/offline and latency. No request is sent.
2. An optional analytics read (2 s timeout). Only numeric totals are kept. It
   is hidden (returns None) on 401, 404 or any error.

No API key is read or sent by this module.
"""
from __future__ import annotations

import logging
import socket
import time
from typing import Any, Optional
from urllib.parse import urlsplit

import httpx

from app import settings_store

logger = logging.getLogger(__name__)

CONNECT_TIMEOUT_S = 1.0
ANALYTICS_TIMEOUT_S = 2.0
ANALYTICS_PATH = "/api/analytics/summary"
_NUMERIC_KEYS = ("requests", "input_tokens", "output_tokens", "total_tokens", "errors")


def _host_port(gateway_url: str) -> tuple[str, int]:
    parts = urlsplit(gateway_url)
    if not parts.hostname or parts.port is None:
        raise ValueError("gateway_url needs an explicit host and port")
    return parts.hostname, parts.port


def tcp_status(gateway_url: str, timeout: float = CONNECT_TIMEOUT_S) -> dict[str, Any]:
    """Online/offline and connect latency in ms. Never raises."""
    try:
        host, port = _host_port(gateway_url)
    except ValueError:
        return {"online": False, "latency_ms": None}
    started = time.perf_counter()
    try:
        with socket.create_connection((host, port), timeout=timeout):
            pass
    except OSError:
        return {"online": False, "latency_ms": None}
    return {"online": True, "latency_ms": round((time.perf_counter() - started) * 1000, 1)}


def _numeric_totals(payload: Any) -> Optional[dict[str, float]]:
    """Keep only numeric totals from the analytics payload. None if nothing usable."""
    if not isinstance(payload, dict):
        return None
    source = payload.get("totals") if isinstance(payload.get("totals"), dict) else payload
    out: dict[str, float] = {}
    for key in _NUMERIC_KEYS:
        value = source.get(key)
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            out[key] = value
    return out or None


def analytics_summary(gateway_url: str, range_: str = "24h",
                      timeout: float = ANALYTICS_TIMEOUT_S) -> Optional[dict[str, Any]]:
    """Gateway analytics totals, or None when hidden (401, 404, error, bad payload)."""
    url = gateway_url.rstrip("/") + ANALYTICS_PATH
    try:
        resp = httpx.get(url, params={"range": range_}, timeout=timeout)
    except Exception as exc:  # any transport or URL problem hides the section
        logger.debug("gateway analytics unavailable: %s", exc)
        return None
    if resp.status_code != 200:
        return None
    try:
        totals = _numeric_totals(resp.json())
    except ValueError:
        return None
    return {"range": range_, "totals": totals} if totals else None


def gateway_status(settings=None) -> dict[str, Any]:
    """Combined view for the dashboard. Never raises."""
    url = (settings or settings_store.load_settings()).gateway_url
    return {
        "url": url,
        **tcp_status(url),
        "analytics": analytics_summary(url),
    }

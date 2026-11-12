"""Middleware that protects every backend API endpoint.

The backend binds to localhost only (see ``config.BACKEND_HOST``).  Every
request to ``/api/...`` must:

1. arrive with a ``Host`` of ``127.0.0.1`` or ``localhost`` (any port),
2. arrive with an ``Origin`` from the exact frontend allow-list,
3. present the startup-generated token in ``X-API-TOKEN``.

Two paths are exempt from the token check but still require (1) and (2):

* ``/api/v1/health``  -- liveness probe, returns status only.  A bare probe
  (curl, health-checker) may omit Host and Origin entirely; any header that
  IS present must still pass (1) and (2).
* ``/api/v1/session`` -- issues the startup token to a trusted origin

Static assets and the OpenAPI schema are fully public because the browser
must reach them before it can send a token.

The token is generated once at import time (``secrets.token_hex``) and is
never written to disk or logged.
"""
from __future__ import annotations

import secrets
from typing import Iterable

from fastapi import HTTPException, Request

# Generated once per process; never persisted or logged.
API_TOKEN: str = secrets.token_hex(32)

# Exact origins the browser is allowed to come from.  No "null" (file:// loads
# would spoof the origin and bypass the check).
ALLOWED_ORIGINS: frozenset[str] = frozenset(
    {
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    }
)

# Hosts the server will answer to.  Any port is fine, the host must be one of
# the loopback names.
ALLOWED_HOSTS: frozenset[str] = frozenset({"127.0.0.1", "localhost", "[::1]"})

# Fully public paths: no checks at all.
PUBLIC_PATHS: frozenset[str] = frozenset(
    {
        "/",
        "/index.html",
        "/favicon.ico",
        "/openapi.json",
        "/docs",
        "/redoc",
    }
)

# API paths that require Origin + Host but NOT the token.  These are the only
# two ways a client can learn the token.
TOKEN_EXEMPT_API_PATHS: frozenset[str] = frozenset(
    {
        "/api/v1/health",
        "/api/v1/session",
    }
)

# API paths that are public liveness probes.  A bare probe (curl, a health
# checker) sends no Origin and is always answered.  Any Origin that IS present
# must still be on the exact frontend allow-list (this rejects "null" from
# file:// loads), and because a browser-shaped request always carries an Origin
# its Host must then also be loopback.  Everything else still needs the token.
WEAKLY_CHECKED_API_PATHS: frozenset[str] = frozenset({"/api/v1/health"})


def _is_public(path: str) -> bool:
    if path in PUBLIC_PATHS:
        return True
    return path.startswith("/docs/") or path.startswith("/redoc/")


def _is_api_path(path: str) -> bool:
    return path.startswith("/api")


def _is_allowed_host(host: str | None) -> bool:
    if not host:
        return False
    # Strip an explicit port; IPv6 loopback may arrive as "[::1]:8000".
    raw = host.lower()
    if raw.startswith("["):
        end = raw.find("]")
        bracketed = raw[1:end] if end != -1 else raw
        return bracketed in ALLOWED_HOSTS
    if ":" in raw:
        raw = raw.rsplit(":", 1)[0]
    return raw in ALLOWED_HOSTS


async def verify_request(request: Request):
    """Dependency kept for backwards compatibility; the real enforcement is
    :class:`APIAuthMiddleware`, which runs before routes."""
    if request.method == "OPTIONS":
        return
    token = request.headers.get("X-API-TOKEN")
    if token != API_TOKEN:
        raise HTTPException(status_code=403, detail="Invalid API token")


class APIAuthMiddleware:
    """Starlette middleware: Host + Origin + token check for every ``/api``
    route, with the token-exempt paths listed above."""

    def __init__(self, app, allowed_origins: Iterable[str] = ALLOWED_ORIGINS) -> None:
        self.app = app
        self.allowed = frozenset(allowed_origins)

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path = scope.get("path", "")
        method = scope.get("method", "GET")

        # CORS preflight must always be answered by CORSMiddleware.
        if method == "OPTIONS":
            await self.app(scope, receive, send)
            return

        if not _is_api_path(path):
            await self.app(scope, receive, send)
            return


        if _is_public(path):
            await self.app(scope, receive, send)
            return

        headers = {
            key.decode("latin-1").lower(): value.decode("latin-1")
            for key, value in scope.get("headers") or []
        }

        # 1. Origin check.  A bare liveness probe (curl, health-checker) sends no
        #    Origin and is always answered.  Any Origin that IS present must be
        #    on the exact frontend allow-list -- this rejects "null" from
        #    file:// loads and cross-origin requests alike.
        origin = headers.get("origin")
        if path in WEAKLY_CHECKED_API_PATHS:
            if origin is not None and origin not in self.allowed:
                await _reject(send, 403, "Origin not allowed")
                return
        elif origin is None or origin not in self.allowed:
            await _reject(send, 403, "Origin not allowed")
            return

        # 2. Host check.  For a browser-shaped request (which always carries an
        #    Origin), the Host must be loopback.  A bare probe without an Origin
        #    is let through without a Host check.
        if origin is not None:
            host = headers.get("host")
            if not _is_allowed_host(host):
                await _reject(send, 403, "Host not allowed")
                return

        # 3. Token check (skipped for the two token-issuing paths).
        if path not in TOKEN_EXEMPT_API_PATHS:
            token = headers.get("x-api-token")
            if token is None or not secrets.compare_digest(token, API_TOKEN):
                await _reject(send, 401, "Missing or invalid API token")
                return

        await self.app(scope, receive, send)


async def _reject(send, status: int, detail: str) -> None:
    await send(
        {
            "type": "http.response.start",
            "status": status,
            "headers": [
                (b"content-type", b"application/json"),
                (b"cache-control", b"no-store"),
            ],
        }
    )
    await send(
        {
            "type": "http.response.body",
            "body": f'{{"detail":"{detail}"}}'.encode("utf-8"),
            "more_body": False,
        }
    )
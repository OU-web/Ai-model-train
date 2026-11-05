"""Middleware that protects every backend API endpoint.

The backend binds to localhost only (see ``config.BACKEND_HOST``).  Every
request to ``/api/...`` must present a startup-generated token in the
``X-API-TOKEN`` header and an ``Origin`` from the allow-list; everything else
is rejected.  Static assets and the OpenAPI schema are exempt because the
browser needs them before it can send a token.

The token is generated once at import time (``secrets.token_hex``) and is
never written to disk or logged.
"""
from __future__ import annotations

import secrets
from typing import Iterable

from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse

# Generated once per process; never persisted or logged.
API_TOKEN: str = secrets.token_hex(32)

# Origins the browser is allowed to come from.  Localhost dev servers only.
ALLOWED_ORIGINS: frozenset[str] = frozenset(
    {
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "null",  # file:// / Electron loads
    }
)

# Paths that do not need a token because the browser must reach them first.
PUBLIC_PATHS: frozenset[str] = frozenset(
    {
        "/",
        "/index.html",
        "/favicon.ico",
        "/openapi.json",
        "/docs",
        "/redoc",
        "/api/v1/health",  # liveness probe must work without a token
    }
)


def _is_public(path: str) -> bool:
    if path in PUBLIC_PATHS:
        return True
    # Allow the Swagger UI assets and any /docs/* sub-resource.
    return path.startswith("/docs/") or path.startswith("/redoc/")


def _is_api_path(path: str) -> bool:
    return path.startswith("/api")


async def verify_request(request: Request):
    """Dependency kept for backwards compatibility; the real enforcement is
    :class:`APIAuthMiddleware` below, which runs before routes."""
    if request.method == "OPTIONS":
        return
    token = request.headers.get("X-API-TOKEN")
    if token != API_TOKEN:
        raise HTTPException(status_code=403, detail="Invalid API token")


class APIAuthMiddleware:
    """Starlette middleware: token + Origin check for every ``/api`` route."""

    def __init__(self, app, allowed_origins: Iterable[str] = ALLOWED_ORIGINS) -> None:
        self.app = app
        self.allowed = frozenset(allowed_origins)

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path = scope.get("path", "")
        if not _is_api_path(path) or _is_public(path):
            await self.app(scope, receive, send)
            return

        headers = {
            key.decode("latin-1").lower(): value.decode("latin-1")
            for key, value in scope.get("headers") or []
        }

        token = headers.get("x-api-token")
        if token is None or not secrets.compare_digest(token, API_TOKEN):
            await _reject(send, 401, "Missing or invalid API token")
            return

        origin = headers.get("origin")
        if origin is None or origin not in self.allowed:
            await _reject(send, 403, "Origin not allowed")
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
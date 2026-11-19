"""FastAPI application entry point for claude-gui.

The backend binds to localhost by default and exposes:
- /api/v1/health      – liveness
- /api/v1/system     – host metrics
- /api/v1/status     – combined status
- /api/v1/ollama/*   – Ollama connectivity
- /api/v1/jarvis/*   – local chat (J0)
- /api/v1/coding-agent/* – G0 SDK integration
- /api/v1/settings   – configuration

All routes are local-only.  Jarvis never falls back to cloud.
"""
from __future__ import annotations

import asyncio
import logging
import signal
import sys
from contextlib import asynccontextmanager
from typing import AsyncGenerator

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import BACKEND_HOST, BACKEND_PORT
from app.routes import (
    agent,
    health,
    jarvis,
    ollama,
    projects,
    session,
    settings,
    usage,
)
from app.security import APIAuthMiddleware
from app.usage.ollama import ResolveWatcher

logger = logging.getLogger(__name__)


# ------------------------------------------------------------------
# Lifecycle
# ------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Start-up / shut-down hooks."""
    # Import services here so the app starts even if Ollama is down.
    from app.services.coding_agent import coding_agent
    from app.services.jarvis import jarvis

    # Resolve watcher: a background loop that unloads Ollama models while
    # Resolve.exe runs. It checks the setting on every tick, so it stays idle when off.
    watcher_task = asyncio.create_task(ResolveWatcher().run_forever(), name="resolve-watcher")
    yield

    # Clean shutdown.
    watcher_task.cancel()
    await asyncio.gather(watcher_task, return_exceptions=True)
    await coding_agent.shutdown()
    await jarvis.shutdown()


# ------------------------------------------------------------------
# Application
# ------------------------------------------------------------------

app = FastAPI(
    title="claude-gui",
    version="1.0.0",
    description="Local AI workspace backend",
    lifespan=lifespan,
)

# CORS – exact frontend origins only, no credentials (the token is sent in a
# header, not a cookie, so credentialed CORS is unnecessary).
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Every /api request must present an allowed Host and Origin; all but the two
# token-issuing paths must also carry the startup token.
app.add_middleware(APIAuthMiddleware)

# Routers
app.include_router(health.router)
app.include_router(jarvis.router)
app.include_router(ollama.router)
app.include_router(agent.router)
app.include_router(settings.router)
app.include_router(projects.router)
app.include_router(session.router)
app.include_router(usage.router)


# ------------------------------------------------------------------
# CLI entry point
# ------------------------------------------------------------------

def main() -> None:
    """Run the server via ``python -m app.main``."""
    uvicorn.run(
        "app.main:app",
        host=BACKEND_HOST,
        port=BACKEND_PORT,
        reload=False,
        log_level="info",
    )


if __name__ == "__main__":
    main()
"""Session / token issuance.

The startup token is published here and only here.  ``/health`` stays public
but returns status only, so a liveness probe can never leak the token.
This route is exempt from the token check itself; it still requires an
allowed Origin and Host.
"""
from __future__ import annotations

import logging

from fastapi import APIRouter

from app.security import API_TOKEN

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["session"])


@router.get("/session")
async def session():
    return {"api_token": API_TOKEN}
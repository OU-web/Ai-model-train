"""Settings routes: GET, PUT (whole object) and POST /reset. Backed by app/settings_store.py."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, ValidationError

from app.settings_store import AppSettings, load_settings, reset_settings, save_settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/settings", tags=["settings"])


class SettingsSaveRequest(AppSettings):
    """Whole settings object plus the unrestricted-mode confirmation flag."""

    model_config = {"extra": "forbid"}
    confirm_unrestricted: bool = False


@router.get("", response_model=AppSettings)
async def get_settings() -> AppSettings:
    return load_settings()


@router.put("", response_model=AppSettings)
async def put_settings(request: SettingsSaveRequest) -> AppSettings:
    if request.agent.default_autonomy == "unrestricted" and not request.confirm_unrestricted:
        raise HTTPException(
            status_code=400,
            detail="Unrestricted is the default only after confirm_unrestricted is true.",
        )
    data = request.model_dump(exclude={"confirm_unrestricted"})
    try:
        return save_settings(AppSettings.model_validate(data))
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=_readable(exc)) from exc


@router.post("/reset", response_model=AppSettings)
async def post_reset() -> AppSettings:
    return reset_settings()


def _readable(exc: ValidationError) -> str:
    parts = []
    for err in exc.errors():
        where = ".".join(str(p) for p in err.get("loc", ()))
        parts.append(f"{where}: {err.get('msg', 'invalid value')}")
    return "; ".join(parts)

"""Shared test fixtures.

Keeps every test away from the real ``data/`` folder: usage rows and the
settings file go to a temp directory, so a test run never changes user data.
"""
import pytest

from app import settings_store
from app.agent import manifest
from app.usage import auth_probe, db


@pytest.fixture(autouse=True)
def isolated_data(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DB_PATH", tmp_path / "usage.db")
    monkeypatch.setattr(settings_store, "SETTINGS_PATH", tmp_path / "settings.json")
    monkeypatch.setattr(manifest, "CHECKPOINT_DIR", tmp_path / "checkpoints")
    monkeypatch.setattr(manifest, "TRASH_DIR", tmp_path / "trash")
    # Never spawn the real `claude` binary in tests: the probe reports "unknown" (does not block).
    monkeypatch.setattr(auth_probe, "_run_cli", lambda env: None)
    auth_probe.clear_cache()
    yield tmp_path
    auth_probe.clear_cache()

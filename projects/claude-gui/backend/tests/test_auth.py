"""Auth tests for the token + Origin middleware.

Every /api route (except the public /health liveness probe) must present the
startup token in ``X-API-TOKEN`` and an ``Origin`` from the allow-list.
"""
from fastapi.testclient import TestClient

from app.main import app
from app.security import API_TOKEN

client = TestClient(app)

# The Vite dev server origin, allowed by the middleware.
ORIGIN = "http://localhost:5173"


def test_no_token_is_rejected():
    response = client.get("/api/v1/ollama/status", headers={"Origin": ORIGIN})
    assert response.status_code in (401, 403)


def test_wrong_token_is_rejected():
    response = client.get(
        "/api/v1/ollama/status",
        headers={"Origin": ORIGIN, "X-API-TOKEN": "wrong-token"},
    )
    assert response.status_code in (401, 403)


def test_missing_origin_is_rejected():
    response = client.get(
        "/api/v1/ollama/status", headers={"X-API-TOKEN": API_TOKEN}
    )
    assert response.status_code == 403


def test_bad_origin_is_rejected():
    response = client.get(
        "/api/v1/ollama/status",
        headers={"Origin": "https://evil.example", "X-API-TOKEN": API_TOKEN},
    )
    assert response.status_code == 403


def test_valid_token_and_origin_passes():
    response = client.get(
        "/api/v1/ollama/status",
        headers={"Origin": ORIGIN, "X-API-TOKEN": API_TOKEN},
    )
    assert response.status_code == 200


def test_public_health_needs_no_token():
    """The liveness probe is public on purpose: the browser fetches it first to
    learn the startup token."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["api_token"] == API_TOKEN


def test_token_is_random_per_process():
    """Two separate imports must not share a token (no global constant)."""
    import importlib

    import app.security as sec1
    importlib.reload(sec1)
    assert sec1.API_TOKEN != API_TOKEN
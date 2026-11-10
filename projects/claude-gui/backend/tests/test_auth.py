"""Auth tests for the Host + Origin + token middleware.

Every /api route (except the public /health liveness probe and the token
issuer /session) must present a valid Host, an Origin from the exact
frontend allow-list, and the startup token in ``X-API-TOKEN``.
"""
from fastapi.testclient import TestClient

from app.main import app
from app.security import API_TOKEN

client = TestClient(app)

# The Vite dev server origin, allowed by the middleware.
ORIGIN = "http://localhost:5173"
HOST = "localhost:5173"

# Headers every authenticated request carries.
AUTH = {"Origin": ORIGIN, "Host": HOST, "X-API-TOKEN": API_TOKEN}


def test_no_token_is_rejected():
    response = client.get(
        "/api/v1/ollama/status",
        headers={"Origin": ORIGIN, "Host": HOST},
    )
    assert response.status_code == 401


def test_wrong_token_is_rejected():
    response = client.get(
        "/api/v1/ollama/status",
        headers={"Origin": ORIGIN, "Host": HOST, "X-API-TOKEN": "wrong-token"},
    )
    assert response.status_code == 401


def test_missing_origin_is_rejected():
    response = client.get(
        "/api/v1/ollama/status", headers={"Host": HOST, "X-API-TOKEN": API_TOKEN}
    )
    assert response.status_code == 403


def test_null_origin_is_rejected():
    """file:// loads send Origin: null, which must not be accepted."""
    response = client.get(
        "/api/v1/ollama/status",
        headers={"Origin": "null", "Host": HOST, "X-API-TOKEN": API_TOKEN},
    )
    assert response.status_code == 403


def test_bad_origin_is_rejected():
    response = client.get(
        "/api/v1/ollama/status",
        headers={
            "Origin": "https://evil.example",
            "Host": HOST,
            "X-API-TOKEN": API_TOKEN,
        },
    )
    assert response.status_code == 403


def test_bad_host_is_rejected():
    response = client.get(
        "/api/v1/ollama/status",
        headers={
            "Origin": ORIGIN,
            "Host": "evil.example",
            "X-API-TOKEN": API_TOKEN,
        },
    )
    assert response.status_code == 403


def test_valid_request_passes():
    response = client.get("/api/v1/ollama/status", headers=AUTH)
    assert response.status_code == 200


def test_public_health_needs_no_token_or_origin():
    """The liveness probe is public on purpose; it returns status only."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert "api_token" not in body


def test_session_issues_token():
    """The token is published by /session, which still requires an allowed
    Origin and Host."""
    response = client.get(
        "/api/v1/session", headers={"Origin": ORIGIN, "Host": HOST}
    )
    assert response.status_code == 200
    assert response.json()["api_token"] == API_TOKEN


def test_session_rejects_bad_origin():
    response = client.get(
        "/api/v1/session",
        headers={"Origin": "https://evil.example", "Host": HOST},
    )
    assert response.status_code == 403


def test_session_rejects_bad_host():
    response = client.get(
        "/api/v1/session",
        headers={"Origin": ORIGIN, "Host": "evil.example"},
    )
    assert response.status_code == 403

def test_health_route_still_checks_origin_and_host():
    from fastapi.testclient import TestClient
    from app.main import app

    c = TestClient(app)
    bad_origin = c.get("/api/v1/health", headers={"Origin": "null", "Host": "localhost:5173"})
    assert bad_origin.status_code == 403
    bad_host = c.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173", "Host": "evil.example"},
    )
    assert bad_host.status_code in (400, 403)
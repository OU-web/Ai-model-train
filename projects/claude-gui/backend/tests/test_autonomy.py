"""Tests for app.agent.autonomy: enum and parser."""
import pytest

from app.agent.autonomy import AutonomyMode, parse_autonomy


def test_enum_values():
    assert AutonomyMode.ASK.value == "ask"
    assert AutonomyMode.AUTO.value == "auto"
    assert AutonomyMode.UNRESTRICTED.value == "unrestricted"


@pytest.mark.parametrize("raw,expected", [
    ("ask", AutonomyMode.ASK),
    ("ASK", AutonomyMode.ASK),
    ("auto", AutonomyMode.AUTO),
    ("Auto", AutonomyMode.AUTO),
    ("unrestricted", AutonomyMode.UNRESTRICTED),
    (None, AutonomyMode.ASK),
    ("", AutonomyMode.ASK),
    (AutonomyMode.AUTO, AutonomyMode.AUTO),
])
def test_parse_valid(raw, expected):
    assert parse_autonomy(raw) == expected


def test_parse_default():
    assert parse_autonomy(None, default=AutonomyMode.AUTO) == AutonomyMode.AUTO


def test_parse_invalid_raises():
    with pytest.raises(ValueError):
        parse_autonomy("bogus")


def test_unrestricted_route_rejected_without_confirm():
    """Mirrors the route check: unrestricted without confirm_unrestricted is 400."""
    from fastapi.testclient import TestClient
    from app.main import app
    from app.security import API_TOKEN

    client = TestClient(app)
    r = client.post(
        "/api/v1/coding-agent/task",
        json={
            "prompt": "x",
            "project": "demo",
            "autonomy": "unrestricted",
            "confirm_unrestricted": False,
        },
        headers={
            "Origin": "http://localhost:5173",
            "Host": "localhost:5173",
            "X-API-TOKEN": API_TOKEN,
        },
    )
    assert r.status_code == 400
    assert "confirm_unrestricted" in r.json()["detail"].lower()


def test_unrestricted_route_rejected_with_invalid_autonomy():
    from fastapi.testclient import TestClient
    from app.main import app
    from app.security import API_TOKEN

    client = TestClient(app)
    r = client.post(
        "/api/v1/coding-agent/task",
        json={"prompt": "x", "project": "demo", "autonomy": "nope"},
        headers={
            "Origin": "http://localhost:5173",
            "Host": "localhost:5173",
            "X-API-TOKEN": API_TOKEN,
        },
    )
    assert r.status_code == 400
import pytest
from fastapi.testclient import TestClient

from app import settings_store
from app.main import app
from app.security import API_TOKEN

client = TestClient(app)
ORIGIN = "http://localhost:5173"
HOST = "localhost:5173"
URL = "/api/v1/settings"


def _auth(**extra):
    headers = {"Origin": ORIGIN, "Host": HOST, "X-API-TOKEN": API_TOKEN}
    headers.update(extra)
    return headers


@pytest.fixture(autouse=True)
def temp_settings(tmp_path, monkeypatch):
    target = tmp_path / "settings.json"
    monkeypatch.setattr(settings_store, "SETTINGS_PATH", target)
    return target


def test_get_without_token_is_401():
    r = client.get(URL, headers={"Origin": ORIGIN, "Host": HOST})
    assert r.status_code == 401


def test_get_with_bad_origin_is_403():
    r = client.get(URL, headers=_auth(Origin="http://evil.example"))
    assert r.status_code == 403


def test_get_returns_defaults_when_no_file():
    r = client.get(URL, headers=_auth())
    assert r.status_code == 200
    assert r.json()["agent"]["max_turns"] == 40


def test_put_saves_and_get_returns_it(temp_settings):
    body = client.get(URL, headers=_auth()).json()
    body["agent"]["max_turns"] = 60
    r = client.put(URL, json=body, headers=_auth())
    assert r.status_code == 200
    assert r.json()["agent"]["max_turns"] == 60
    assert client.get(URL, headers=_auth()).json()["agent"]["max_turns"] == 60
    assert temp_settings.is_file()


def test_put_out_of_range_is_422():
    body = client.get(URL, headers=_auth()).json()
    body["agent"]["max_turns"] = 500
    r = client.put(URL, json=body, headers=_auth())
    assert r.status_code == 422


def test_put_unknown_key_is_422():
    body = client.get(URL, headers=_auth()).json()
    body["agent"]["surprise"] = True
    r = client.put(URL, json=body, headers=_auth())
    assert r.status_code == 422


def test_put_unrestricted_without_confirm_is_400():
    body = client.get(URL, headers=_auth()).json()
    body["agent"]["default_autonomy"] = "unrestricted"
    r = client.put(URL, json=body, headers=_auth())
    assert r.status_code == 400


def test_put_unrestricted_with_confirm_is_saved():
    body = client.get(URL, headers=_auth()).json()
    body["agent"]["default_autonomy"] = "unrestricted"
    body["confirm_unrestricted"] = True
    r = client.put(URL, json=body, headers=_auth())
    assert r.status_code == 200
    assert r.json()["agent"]["default_autonomy"] == "unrestricted"
    assert "confirm_unrestricted" not in r.json()


def test_put_bad_gateway_is_422():
    body = client.get(URL, headers=_auth()).json()
    body["gateway_url"] = "http://example.com:31415"
    r = client.put(URL, json=body, headers=_auth())
    assert r.status_code == 422


def test_reset_restores_defaults():
    body = client.get(URL, headers=_auth()).json()
    body["agent"]["max_turns"] = 99
    assert client.put(URL, json=body, headers=_auth()).status_code == 200
    r = client.post(f"{URL}/reset", headers=_auth())
    assert r.status_code == 200
    assert r.json()["agent"]["max_turns"] == 40


def test_settings_body_has_no_secret_fields():
    body = client.get(URL, headers=_auth()).json()
    text = str(body).lower()
    for word in ("token", "secret", "password", "api_key"):
        assert word not in text

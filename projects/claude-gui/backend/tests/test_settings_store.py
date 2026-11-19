import json

import pytest
from pydantic import ValidationError

from app import settings_store
from app.settings_store import AppSettings, load_settings, reset_settings, save_settings


def test_defaults_match_plan():
    s = AppSettings()
    assert s.gateway_url == "http://127.0.0.1:31415"
    assert s.agent.model == "auto"
    assert s.agent.default_autonomy == "ask"
    assert s.agent.max_turns == 40
    assert s.agent.daily_run_cap == 100
    assert s.agent.checkpoint_skip_mb == 5
    assert s.jarvis.model == "qwen3:8b"
    assert s.jarvis.context_length == 8192
    assert s.jarvis.keep_alive_min == 5
    assert s.jarvis.free_vram_for_resolve is True
    assert s.usage.pro_price_inr is None
    assert s.usage.calling_budget_inr == 300
    assert s.usage.warn_pct == 80
    assert s.usage.history_days == 90


@pytest.mark.parametrize(
    "path,value",
    [
        ("agent.max_turns", 0),
        ("agent.max_turns", 201),
        ("agent.daily_run_cap", 0),
        ("agent.daily_run_cap", 1001),
        ("agent.checkpoint_skip_mb", 0),
        ("agent.checkpoint_skip_mb", 101),
        ("agent.default_autonomy", "yolo"),
        ("agent.model", "bad model!"),
        ("agent.model", "x" * 81),
        ("jarvis.context_length", 2047),
        ("jarvis.context_length", 32769),
        ("jarvis.keep_alive_min", 121),
        ("jarvis.model", "qwen 3"),
        ("usage.pro_price_inr", -1),
        ("usage.pro_price_inr", 100001),
        ("usage.warn_pct", 49),
        ("usage.history_days", 6),
        ("usage.history_days", 366),
    ],
)
def test_out_of_range_values_are_refused(path, value):
    section, field = path.split(".")
    data = {section: {field: value}}
    with pytest.raises(ValidationError):
        AppSettings.model_validate(data)


def test_unknown_keys_are_refused():
    with pytest.raises(ValidationError):
        AppSettings.model_validate({"agent": {"surprise": 1}})
    with pytest.raises(ValidationError):
        AppSettings.model_validate({"surprise": 1})


@pytest.mark.parametrize(
    "url",
    [
        "https://127.0.0.1:31415",
        "http://example.com:31415",
        "http://127.0.0.1",
        "http://127.0.0.1:0",
        "http://127.0.0.1:70000",
        "http://127.0.0.1:31415/v1",
        "http://127.0.0.1:31415?x=1",
        "http://127.0.0.1:31415#frag",
        "ftp://127.0.0.1:31415",
    ],
)
def test_gateway_url_must_be_local_http_origin(url):
    with pytest.raises(ValidationError):
        AppSettings(gateway_url=url)


def test_gateway_url_accepts_localhost_and_trailing_slash():
    assert AppSettings(gateway_url="http://localhost:31415/").gateway_url == "http://localhost:31415"


def test_missing_file_gives_defaults(tmp_path):
    assert load_settings(tmp_path / "nope.json") == AppSettings()


def test_corrupt_file_gives_defaults_and_is_left_alone(tmp_path):
    target = tmp_path / "settings.json"
    target.write_text("{not json", encoding="utf-8")
    assert load_settings(target) == AppSettings()
    assert target.read_text(encoding="utf-8") == "{not json"


def test_out_of_range_file_gives_defaults(tmp_path):
    target = tmp_path / "settings.json"
    target.write_text(json.dumps({"agent": {"max_turns": 9999}}), encoding="utf-8")
    assert load_settings(target) == AppSettings()


def test_save_then_load_round_trip_and_no_temp_files_left(tmp_path):
    target = tmp_path / "data" / "settings.json"
    s = AppSettings()
    s.agent.max_turns = 75
    saved = save_settings(s, target)
    assert saved.agent.max_turns == 75
    assert load_settings(target).agent.max_turns == 75
    leftovers = [p.name for p in target.parent.iterdir() if p.name != "settings.json"]
    assert leftovers == []


def test_failed_save_keeps_old_file(tmp_path, monkeypatch):
    target = tmp_path / "settings.json"
    save_settings(AppSettings(), target)
    before = target.read_text(encoding="utf-8")

    def boom(*_args, **_kwargs):
        raise OSError("disk full")

    monkeypatch.setattr(settings_store.os, "replace", boom)
    with pytest.raises(OSError):
        save_settings(AppSettings(), target)
    assert target.read_text(encoding="utf-8") == before
    assert [p.name for p in tmp_path.iterdir()] == ["settings.json"]


def test_reset_restores_defaults(tmp_path):
    target = tmp_path / "settings.json"
    s = AppSettings()
    s.jarvis.context_length = 4096
    save_settings(s, target)
    assert reset_settings(target) == AppSettings()
    assert load_settings(target) == AppSettings()


def test_no_setting_name_suggests_a_secret():
    banned = ("token", "key", "secret", "password", "credential")

    def names(model, prefix=""):
        for name, field in model.model_fields.items():
            yield f"{prefix}{name}"
            annotation = field.annotation
            if isinstance(annotation, type) and issubclass(annotation, settings_store.BaseModel):
                yield from names(annotation, prefix=f"{prefix}{name}.")

    all_names = list(names(AppSettings))
    assert all_names
    for full in all_names:
        lowered = full.lower()
        assert not any(word in lowered for word in banned), full

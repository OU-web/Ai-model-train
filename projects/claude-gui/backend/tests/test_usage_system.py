"""Disk and GPU temperature readings. Hardware is faked; nothing real is touched."""
import shutil
from types import SimpleNamespace

from app.services import metrics
from app.usage import system


def test_disk_info_reports_free_space(monkeypatch, tmp_path):
    gib = 1024 ** 3
    monkeypatch.setattr(
        system.shutil, "disk_usage",
        lambda p: shutil._ntuple_diskusage(total=100 * gib, used=40 * gib, free=60 * gib),
    )
    info = system.disk_info(tmp_path)
    assert info == {"total_gb": 100.0, "free_gb": 60.0, "used_percent": 40.0}


def test_disk_info_none_when_unreadable(monkeypatch, tmp_path):
    def boom(p):
        raise OSError("no drive")
    monkeypatch.setattr(system.shutil, "disk_usage", boom)
    assert system.disk_info(tmp_path) is None


def test_disk_info_none_for_zero_total(monkeypatch, tmp_path):
    monkeypatch.setattr(
        system.shutil, "disk_usage",
        lambda p: shutil._ntuple_diskusage(total=0, used=0, free=0),
    )
    assert system.disk_info(tmp_path) is None


def _fake_nvml(temp=None, raise_on_temp=False):
    def temperature(handle, sensor):
        if raise_on_temp:
            raise RuntimeError("driver busy")
        return temp
    return SimpleNamespace(
        nvmlDeviceGetHandleByIndex=lambda i: "h0",
        nvmlDeviceGetTemperature=temperature,
        NVML_TEMPERATURE_GPU=0,
    )


def test_gpu_temperature_reads_nvml(monkeypatch):
    monkeypatch.setattr(metrics, "_load_pynvml", lambda: _fake_nvml(temp=61))
    assert system.gpu_temperature_c() == 61


def test_gpu_temperature_none_without_nvml(monkeypatch):
    monkeypatch.setattr(metrics, "_load_pynvml", lambda: None)
    assert system.gpu_temperature_c() is None


def test_gpu_temperature_none_on_driver_error(monkeypatch):
    monkeypatch.setattr(metrics, "_load_pynvml", lambda: _fake_nvml(raise_on_temp=True))
    assert system.gpu_temperature_c() is None


def test_host_extras_never_raises(monkeypatch):
    def boom():
        raise RuntimeError("everything broke")
    monkeypatch.setattr(metrics, "_load_pynvml", boom)
    monkeypatch.setattr(system.shutil, "disk_usage", boom)
    extras = system.host_extras()
    assert extras == {"disk": None, "gpu_temperature_c": None}

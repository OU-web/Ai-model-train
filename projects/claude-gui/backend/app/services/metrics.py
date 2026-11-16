"""Host metrics collection.

CPU / system memory come from psutil.  GPU metrics come from pynvml when the
NVML library is present; otherwise the fields stay None and the dashboard
renders gracefully.  This module never touches the network.
"""
from __future__ import annotations

import logging
from typing import Optional

from app.models.schemas import SystemMetrics

logger = logging.getLogger(__name__)

_psutil = None
_pynvml = None
_nvml_inited = False


def _load_psutil():
    global _psutil
    if _psutil is None:
        try:
            import psutil as _p  # type: ignore
            _psutil = _p
        except Exception as exc:  # pragma: no cover - depends on env
            logger.debug("psutil unavailable: %s", exc)
            _psutil = False
    return _psutil if _psutil is not False else None


def _load_pynvml():
    global _pynvml, _nvml_inited
    if _pynvml is None:
        try:
            import pynvml  # type: ignore
            pynvml.nvmlInit()
            _pynvml = pynvml
            _nvml_inited = True
        except Exception as exc:  # pragma: no cover - depends on env
            logger.debug("pynvml unavailable: %s", exc)
            _pynvml = False
    return _pynvml if _pynvml is not False else None


# Prime psutil CPU percent on first call so subsequent reads are accurate
_psutil_initialized = False


def collect() -> SystemMetrics:
    global _psutil_initialized
    m = SystemMetrics()

    psutil = _load_psutil()
    if psutil:
        try:
            if not _psutil_initialized:
                psutil.cpu_percent(interval=None)  # primer call
                _psutil_initialized = True
            m.cpu_percent = round(psutil.cpu_percent(interval=None), 1)
            vm = psutil.virtual_memory()
            m.memory_total_mb = int(vm.total / (1024 * 1024))
            m.memory_used_mb = int(vm.used / (1024 * 1024))
            m.memory_percent = round(vm.percent, 1)
        except Exception as exc:  # pragma: no cover
            logger.debug("psutil metrics failed: %s", exc)

    pynvml = _load_pynvml()
    if pynvml:
        try:
            handle = pynvml.nvmlDeviceGetHandleByIndex(0)
            name = pynvml.nvmlDeviceGetName(handle)
            if isinstance(name, bytes):
                name = name.decode("utf-8", "ignore")
            m.gpu_name = name
            util = pynvml.nvmlDeviceGetUtilizationRates(handle)
            m.gpu_utilization_percent = round(util.gpu, 1)
            mem = pynvml.nvmlDeviceGetMemoryInfo(handle)
            m.gpu_memory_total_mb = int(mem.total / (1024 * 1024))
            m.gpu_memory_used_mb = int(mem.used / (1024 * 1024))
            m.gpu_memory_percent = round(100.0 * mem.used / mem.total, 1)
        except Exception as exc:  # pragma: no cover
            logger.debug("pynvml metrics failed: %s", exc)

    return m
"""Extra host readings for the dashboard: workspace disk and GPU temperature.

``services/metrics.collect()`` already gives CPU, RAM and GPU load and memory.
This module adds only what it lacks (disk free on the workspace drive, GPU
temperature), reusing the same lazy psutil / pynvml loaders. Every read is
fail-soft: a missing library or a driver error yields None, never an exception.
"""
from __future__ import annotations

import logging
import shutil
from typing import Any, Optional

from app.agent.paths import workspace_root
from app.services import metrics

logger = logging.getLogger(__name__)

_GIB = 1024 ** 3


def disk_info(path=None) -> Optional[dict[str, Any]]:
    """Free space on the drive that holds the workspace. None if it cannot be read."""
    try:
        target = path or workspace_root()
        usage = shutil.disk_usage(target)
    except Exception as exc:  # pragma: no cover - depends on env
        logger.debug("disk usage failed: %s", exc)
        return None
    total = usage.total
    if total <= 0:
        return None
    return {
        "total_gb": round(total / _GIB, 1),
        "free_gb": round(usage.free / _GIB, 1),
        "used_percent": round(100.0 * (total - usage.free) / total, 1),
    }


def gpu_temperature_c() -> Optional[int]:
    """GPU 0 core temperature in Celsius via NVML, or None."""
    try:
        pynvml = metrics._load_pynvml()
        if not pynvml:
            return None
        handle = pynvml.nvmlDeviceGetHandleByIndex(0)
        temp = pynvml.nvmlDeviceGetTemperature(handle, pynvml.NVML_TEMPERATURE_GPU)
    except Exception as exc:  # pragma: no cover - depends on driver
        logger.debug("gpu temperature failed: %s", exc)
        return None
    return int(temp) if isinstance(temp, (int, float)) else None


def host_extras() -> dict[str, Any]:
    """Disk and GPU temperature. Never raises."""
    return {"disk": disk_info(), "gpu_temperature_c": gpu_temperature_c()}

"""File upload service for the coding agent.

Saves multipart uploads into ``projects/<name>/inputs/`` with strict name
sanitisation and size/count limits.  Partial files are deleted on failure.
"""
from __future__ import annotations

import logging
import os
import re
from pathlib import Path
from typing import Any

from app.agent.paths import resolve_project

logger = logging.getLogger(__name__)

MAX_FILES = 10
MAX_BYTES = 25 * 1024 * 1024  # 25 MB
MAX_NAME_LEN = 100

# Reserved Windows device names; also block the bare name so CON.txt is blocked.
_RESERVED = frozenset(
    {
        "CON", "PRN", "AUX", "NUL",
        "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9",
        "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
    }
)

_BLOCKED_EXTENSIONS = frozenset(
    {".exe", ".dll", ".msi", ".bat", ".cmd", ".ps1", ".scr", ".vbs", ".com", ".lnk"}
)


def _sanitise(name: str) -> str | None:
    """Return a safe basename, or ``None`` when the name is unusable."""
    if not isinstance(name, str):
        return None
    # Strip any directory component; keep only the basename.
    name = os.path.basename(name.replace("\\", "/"))
    if not name or name in (".", ".."):
        return None
    if len(name) > MAX_NAME_LEN:
        return None
    stem, ext = os.path.splitext(name)
    if stem.upper() in _RESERVED:
        return None
    if stem == "":
        return None
    if name.endswith(".") or name.endswith(" "):
        return None
    if ext.lower() in _BLOCKED_EXTENSIONS:
        return None
    return name


def _dedupe(name: str, used: set[str]) -> str:
    if name not in used:
        return name
    stem, ext = os.path.splitext(name)
    i = 2
    while True:
        candidate = f"{stem}_{i}{ext}"
        if candidate not in used:
            return candidate
        i += 1


def _extract_text(dest: Path, name: str) -> str | None:
    ext = os.path.splitext(name)[1].lower()
    try:
        if ext == ".pdf":
            from pypdf import PdfReader
            reader = PdfReader(str(dest))
            return "\n\n".join(page.extract_text() or "" for page in reader.pages)
        if ext == ".docx":
            import docx
            doc = docx.Document(str(dest))
            return "\n\n".join(p.text for p in doc.paragraphs)
    except Exception as exc:  # pragma: no cover - extraction best-effort
        logger.warning("text extraction failed for %s: %s", dest, exc)
    return None


def save_upload(project: str, files: list[Any]) -> list[dict[str, Any]]:
    """Save ``files`` (FastAPI UploadFile objects) into ``projects/<project>/inputs/``.

    Returns a list of dicts: ``{name, path, size, text_path}`` where ``path`` is
    relative to the project folder and ``text_path`` is null when no text was
    extracted.
    """
    project_dir = resolve_project(project)  # ValueError for bad projects
    inputs = project_dir / "inputs"
    inputs.mkdir(parents=True, exist_ok=True)

    if not files:
        raise ValueError("no files uploaded")
    if len(files) > MAX_FILES:
        raise ValueError(f"too many files: {len(files)} (max {MAX_FILES})")

    used: set[str] = set()
    saved: list[dict[str, Any]] = []
    for upload in files:
        raw_name = getattr(upload, "filename", None) or getattr(upload, "name", None) or ""
        safe = _sanitise(raw_name)
        if safe is None:
            raise ValueError(f"invalid file name: {raw_name!r}")
        safe = _dedupe(safe, used)
        used.add(safe)
        dest = inputs / safe
        size = 0
        try:
            with open(dest, "wb") as out:
                while True:
                    chunk = upload.file.read(65536)
                    if not chunk:
                        break
                    size += len(chunk)
                    if size > MAX_BYTES:
                        out.close()
                        dest.unlink(missing_ok=True)
                        raise ValueError(
                            f"{safe!r} exceeds the {MAX_BYTES // (1024 * 1024)} MB limit"
                        )
                    out.write(chunk)
        except ValueError:
            raise
        except Exception as exc:
            dest.unlink(missing_ok=True)
            raise ValueError(f"could not save {safe!r}: {exc}") from exc
        text_path = None
        text = _extract_text(dest, safe)
        if text is not None:
            text_path = safe + ".txt"
            (inputs / text_path).write_text(text, encoding="utf-8")
        saved.append(
            {
                "name": safe,
                "path": f"inputs/{safe}",
                "size": size,
                "text_path": text_path,
            }
        )
    return saved
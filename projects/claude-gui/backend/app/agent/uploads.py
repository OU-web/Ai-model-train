"""File upload service for the coding agent.

Saves multipart uploads into ``projects/<name>/inputs/`` with name sanitising
and size/count limits.  If any file in a request fails, every file saved by
that request is removed again, so a rejected upload leaves nothing behind.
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
MAX_BYTES = 25 * 1024 * 1024  # 25 MB per file
MAX_NAME_LEN = 100

# Reserved Windows device names; the bare stem is blocked so CON.txt is blocked too.
_RESERVED = frozenset(
    {
        "CON", "PRN", "AUX", "NUL",
        "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9",
        "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
    }
)

# Executables and scripts: refused unless the task is unrestricted.
_BLOCKED_EXTENSIONS = frozenset(
    {".exe", ".dll", ".msi", ".bat", ".cmd", ".ps1", ".scr", ".vbs", ".com", ".lnk"}
)

_UNSAFE_CHARS = re.compile(r"[^A-Za-z0-9._ -]")


def _sanitise(name: str, allow_executables: bool) -> str:
    """Return a safe basename.  Raises ``ValueError`` when nothing usable is left.

    Directory parts are dropped, unsafe characters become ``_``, leading dots
    are removed (no hidden or ``.env`` files), and over-long names are cut
    down to ``MAX_NAME_LEN`` while keeping the extension.
    """
    if not isinstance(name, str):
        raise ValueError("file has no name")
    base = os.path.basename(name.replace("\\", "/")).strip()
    stem, ext = os.path.splitext(base)
    ext = _UNSAFE_CHARS.sub("_", ext)[:16].rstrip(". ")
    stem = _UNSAFE_CHARS.sub("_", stem).strip(". _")
    if not stem:
        raise ValueError(f"invalid file name: {name!r}")
    if stem.upper() in _RESERVED:
        stem = f"_{stem}"
    if ext.lower() in _BLOCKED_EXTENSIONS and not allow_executables:
        raise ValueError(
            f"{name!r}: executable files are blocked (use unrestricted autonomy to allow them)"
        )
    room = MAX_NAME_LEN - len(ext)
    return stem[:room] + ext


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
    except Exception as exc:  # best-effort: the file is still saved without text
        logger.warning("text extraction failed for %s: %s", dest, exc)
    return None


def save_upload(
    project: str,
    files: list[Any],
    allow_executables: bool = False,
) -> list[dict[str, Any]]:
    """Save ``files`` (FastAPI UploadFile objects) into ``projects/<project>/inputs/``.

    Returns ``{name, path, size, text_path}`` per file; ``path`` is relative to
    the project folder and ``text_path`` is null when no text was extracted.
    Raises ``ValueError`` for bad input; nothing from the request is kept then.
    """
    project_dir = resolve_project(project)  # ValueError for bad projects
    if not files:
        raise ValueError("no files uploaded")
    if len(files) > MAX_FILES:
        raise ValueError(f"too many files: {len(files)} (max {MAX_FILES})")

    inputs = project_dir / "inputs"
    inputs.mkdir(parents=True, exist_ok=True)

    used: set[str] = set()
    saved: list[dict[str, Any]] = []
    written: list[Path] = []  # everything to remove if the request fails
    try:
        for upload in files:
            raw_name = getattr(upload, "filename", None) or getattr(upload, "name", None) or ""
            safe = _dedupe(_sanitise(raw_name, allow_executables), used)
            used.add(safe)
            dest = inputs / safe
            written.append(dest)
            size = 0
            try:
                with open(dest, "wb") as out:
                    while True:
                        chunk = upload.file.read(65536)
                        if not chunk:
                            break
                        size += len(chunk)
                        if size > MAX_BYTES:
                            raise ValueError(
                                f"{safe!r} exceeds the {MAX_BYTES // (1024 * 1024)} MB limit"
                            )
                        out.write(chunk)
            except ValueError:
                raise
            except Exception as exc:
                raise ValueError(f"could not save {safe!r}: {exc}") from exc

            text_path = None
            text = _extract_text(dest, safe)
            if text is not None:
                text_path = safe + ".txt"
                text_dest = inputs / text_path
                written.append(text_dest)
                text_dest.write_text(text, encoding="utf-8")
            saved.append(
                {
                    "name": safe,
                    "path": f"inputs/{safe}",
                    "size": size,
                    "text_path": text_path,
                }
            )
    except Exception:
        for path in written:
            path.unlink(missing_ok=True)
        raise
    return saved

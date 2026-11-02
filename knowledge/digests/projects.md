# `projects` Subfolder Digest

## What this subfolder teaches (3-6 bullets)

- **24 project templates** across 6 language/framework categories: general, C++, Python, Node.js, Web, ESP32
- **Consistent project structure** across all templates: `src/`, `tests/`, `docs/`, `scripts/`, `.env.example`, `.gitignore`, `AGENTS.md`, `README.md`
- **Language-agnostic template pattern** with identical README.md and AGENTS.md structure adapted per language
- **Development workflow standardization**: environment setup, dependency installation, local running, testing, contributing
- **Configuration via environment variables** (`.env` from `.env.example`) — never hardcode secrets
- **AI agent instructions** (AGENTS.md) embedded in every project with coding, testing, git, and communication rules

## Rules/Instructions worth keeping (verbatim)

**From AGENTS.md (all projects share this):**
- "Follow existing conventions in the codebase. Match style, naming, and patterns already present."
- "Prefer simple, maintainable solutions over clever abstractions."
- "No hardcoded secrets — use environment variables via `.env`."
- "Minimal dependencies — avoid adding packages unless necessary."
- "Write tests for new code — place in `tests/` mirroring `src/` structure."
- "Run tests before committing — verify locally."
- "Keep tests fast and deterministic — no flaky tests, no external dependencies in unit tests."
- "Check status before changes — `git status`"
- "No destructive commands without explicit permission (no `reset --hard`, `push --force`, etc.)"
- "Do not overwrite uncommitted changes — stash or commit first."
- "Commit messages: Clear, imperative mood (e.g., 'Add user authentication', not 'Added...')"
- "Be direct and precise — explain what changed and why."
- "Reference files with paths — e.g., `src/utils/config.py:42`"
- "Ask before deleting files, deploying, or destructive operations."

## Tools, Plugins, Libraries and Versions Named

| Project Type | Build/Run Tools | Testing | Config |
|--------------|----------------|---------|--------|
| **General** | Any (Python, Node, Go) | pytest, jest | `.env` |
| **C++** | CMake 3.20+, C++20 compiler | ctest | CMake options |
| **Python** | python 3.x, venv, pip | pytest, coverage | `.env`, pyproject.toml |
| **Node.js** | npm, Node.js, nodemon | jest | `.env`, package.json |
| **Web** | python -m http.server, npx serve | Playwright (optional) | None (static) |
| **ESP32** | PlatformIO (pio), Arduino framework | pio test (native/target) | platformio.ini |

**Common across all:**
- Git for version control
- MIT license (or choice)
- Pre-commit hooks (optional)

## Contradictions, Duplicates, or Outdated Advice

- **Massive duplication**: 24 projects but only 6 unique templates — each has `-final`, `-2`, `-3` variants that appear identical
- **Legacy encoding**: AGENTS.md files use non-UTF-8 encoding (Windows-1252/Shift-JIS/GBK) with � replacement characters for dashes/bullets
- **Template vs Project confusion**: Same templates exist in both `projects/` and `templates/` folders
- **Outdated CMake version**: "CMake 3.20+" — current is 3.30+
- **Generic placeholders**: `<this-repo>` in clone commands, no actual repo URLs
- **No pinned dependency versions**: requirements.txt, package.json, platformio.ini lack version pinning
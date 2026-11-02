# `templates` Subfolder Digest

## What this subfolder teaches (3-6 bullets)

- **8 project template categories** matching the `projects/` folder: general, C++, Python, Node.js, Web, ESP32, plus Motion Canvas and Motion (Remotion)
- **Templates are canonical sources** — `projects/` appears to be instantiated copies of these templates
- **Motion/Remotion templates** are unique to this folder with extensive skill system for video creation
- **Motion Canvas template** is a built Vite/TypeScript project (has dist/, output/, node_modules)
- **Consistent structure**: Each template has README.md, AGENTS.md, and format-appropriate config files

## Rules/Instructions worth keeping (verbatim)

**From general-project/AGENTS.md (same as projects):**
- "Follow existing conventions in the codebase. Match style, naming, and patterns already present."
- "Prefer simple, maintainable solutions over clever abstractions."
- "No hardcoded secrets — use environment variables via `.env`."
- "Minimal dependencies — avoid adding packages unless necessary."

**From Remotion Best Practices (motion-project):**
- "Preserve user changes — don't overwrite surprising changes, assume intentional or ask"
- "Open the preview before building the video — start Studio and open preview in browser before writing composition"
- "Only render if the user is very explicit — 'Render the video', 'Export', 'Give me the MP4'"
- "Keep editable values inline on each instance" (for Studio interactivity)
- "Use `interpolate()` inline for animations — not extracted to variables"
- "Keep all CSS styles inline — plain object to `style`, no constants, no spreading, no math"

## Tools, Plugins, Libraries and Versions Named

| Template | Key Tools | Notable Libraries |
|----------|-----------|-------------------|
| **general-project** | Git, any language toolchain | None prescribed |
| **cpp-project** | CMake 3.20+, C++20 compiler | None prescribed |
| **python-project** | Python 3.x, pip, venv | pyproject.toml (modern packaging) |
| **node-project** | npm, Node.js, nodemon | package.json |
| **web-project** | python http.server, npx serve | Optional: package.json for dev tools |
| **esp32-arduino** | PlatformIO (pio), Arduino framework | PlatformIO Registry libraries |
| **motion-canvas-project** | Vite, TypeScript, Motion Canvas | @motion-canvas/core, @motion-canvas/2d |
| **motion-project (Remotion)** | Remotion, React, Node.js | remotion, @remotion/paths, @remotion/studio |

**Remotion-specific:**
- `npx create-video@latest --yes --blank --no-tailwind` — scaffolding
- `npx remotion studio` — interactive preview
- `npx remotion render` — video export
- Algolia search API for docs: `https://plsduol1ca-dsn.algolia.net/1/indexes/*/queries`
- Remotion docs as Markdown: append `.md` to any docs URL

## Contradictions, Duplicates, or Outdated Advice

- **Duplicate with `projects/`**: Same 6 templates exist in both folders — `projects/` appears to be instantiated copies
- **Motion Canvas vs Motion (Remotion)**: Two different motion graphics frameworks in templates — could be confusing
- **Motion Canvas is pre-built**: Has `dist/`, `output/`, `package-lock.json` — not a clean template
- **Remotion version pinned in skill**: `version: 4.0.539` — may be outdated
- **Algolia API key exposed**: Search API key `3e42dbd4f895fe93ff5cf40d860c4a85` and app ID `PLSDUOL1CA` in plain text
- **Legacy encoding**: AGENTS.md files use non-UTF-8 encoding
- **No version pinning**: Templates don't pin dependency versions
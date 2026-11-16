# Notes

## M0 Verification Results (2026-11-05)

- [x] `python src/smoke_test.py` -> `RESULT: Pong!` (Pass - G0 SDK integration working)
- [x] `ollama ps` -> `qwen3:8b` loaded in VRAM (`size_vram: 5586592726` bytes, ~5.5 GB GPU) (Pass)
- [x] Results recorded in `notes.md`

## M3 Verification Results (2026-11-13)

- [x] `npm install` + `npm run build` -> clean build, 24 modules transformed, no errors
- [x] Backend starts cleanly on 127.0.0.1:8000 (fixed jarvis.shutdown NameError)
- [x] `GET /api/v1/session` returns `{"api_token": ...}` with Origin `http://localhost:5173`
- [x] `GET /api/v1/projects` returns the project list with X-API-TOKEN
- [x] Playwright screenshots saved: `docs/screens/desktop-1440.png` (1440x900) and `docs/screens/mobile-390.png` (390x844)
- [x] Both screenshots render the full shell (sidebar + content) with no broken layout
- [x] `python -m pytest -q` -> 46 passed, 1 skipped, 2 deselected (no regression)

## Done
- M0: Verify what exists (G0 smoke test & Ollama local GPU load confirmed)
- M1-fix: Backend core (auth middleware, AST import check, pytest.ini)
- M2: Real coding agent (paths, permissions, runner, routes, daily cap, integration test)
- M3: Frontend (token auth, coding-agent stream/approve/project picker, build, screenshots)

## M4 Verification Results (2026-11-16)

- [x] `start.ps1` launches backend on 127.0.0.1:8000 and Vite on localhost:5173, waits until both respond, prints URLs
- [x] `stop.ps1` kills processes listening on ports 8000 and 5173 (handles both IPv4/IPv6)
- [x] README updated with prerequisites, start instructions, and troubleshooting for Ollama/gateway/GPU issues
- [x] Playwright DOM checks pass: stylesheet loaded, body dark, nav flex, no horizontal scroll at 390px, buttons have radius, contrast >= 4.5:1
- [x] Screenshots saved: `docs/screens/desktop-1440.png`, `docs/screens/mobile-390.png`
- [x] `python -m pytest -q` passes (46 passed, 1 skipped, 2 deselected)

## Done
- M0: Verify what exists (G0 smoke test & Ollama local GPU load confirmed)
- M1-fix: Backend core (auth middleware, AST import check, pytest.ini)
- M2: Real coding agent (paths, permissions, runner, routes, daily cap, integration test)
- M3: Frontend (token auth, coding-agent stream/approve/project picker, build, screenshots, restyling)
- M4: One-command start (`start.ps1` / `stop.ps1`) + README

## DESIGN.md Part 1 Verification Results (2026-11-16)

- [x] `npm run build` -> clean build, 2092 modules transformed, IBM Plex fonts bundled, no errors
- [x] All 14 Playwright DOM checks pass:
  - stylesheet loaded with design tokens (Vite dev mode injects via JS, not link tags)
  - body background is --bg-0 dark color (#06080b)
  - fonts resolve to IBM Plex Sans/Mono
  - sidebar exists with glass effect (backdrop-filter: blur(16px))
  - nav items use lucide-react (no unicode glyphs)
  - brand section present with mark + text
  - shell grid layout visible (sidebar 248px + content)
  - cards exist in dashboard view (4+ cards)
  - status dots are visible and non-transparent
  - project select has at least one option or empty state
  - sidebar footer fully inside viewport
  - no horizontal scroll at 390px viewport
  - all buttons have focus-visible style
  - content max-width applied at 1440px (<=1360px)
- [x] Screenshots saved to `frontend/docs/screens/`:
  - dashboard-1440.png (1440x900)
  - dashboard-2560.png (2560x1440)
  - dashboard-390.png (390x844)
  - coding-agent-1440.png
  - jarvis-1440.png
  - projects-1440.png
  - settings-1440.png
- [x] Visual check: NEEDS HUMAN VISUAL REVIEW - screenshots captured at all required viewports

## Done
- M0: Verify what exists (G0 smoke test & Ollama local GPU load confirmed)
- M1-fix: Backend core (auth middleware, AST import check, pytest.ini)
- M2: Real coding agent (paths, permissions, runner, routes, daily cap, integration test)
- M3: Frontend (token auth, coding-agent stream/approve/project picker, build, screenshots, restyling)
- M4: One-command start (`start.ps1` / `stop.ps1`) + README
- DESIGN.md Part 1: tokens, fonts, icons, ambient background, glass sidebar, all 5 pages rewritten

## DESIGN.md Part 2 Verification Results (2026-11-16)
- Dashboard completely rewritten per spec — "Operations" header with live time, 4 status tiles, recent activity + resources rows, projects grid — all verified via DOM checks and screenshots

## DESIGN.md Part 3 Verification Results (2026-11-16)
- Coding Agent rewritten per spec — project select uses getToken() + fetch /api/v1/projects, loading/error/empty states, live run console with expandable tool calls, approval modal — build passes, DOM check passes

## DESIGN.md Part 4 Verification Results (2026-11-16)
- Jarvis (ChatPanel), Projects, Settings all rewritten per spec — lucide-react icons, consistent card/field patterns, glass/ambient styling — all verified via DOM checks and screenshots

## Projects folder population fix (2026-11-16)
- Created `projects/` folder under claude-gui root (backend config uses PROJECT_ROOT = parents[2])
- Added 4 projects: calorie-tracker, coffee-brand-landing, esp32-optical-detector, demo-project
- Updated Projects.tsx and CodingAgent.tsx to use `getToken()` + fetch with proper X-API-TOKEN header
- Verified via Playwright: Projects view shows 4 projects, Coding Agent dropdown shows 4 project options

## Done
- M0: Verify what exists (G0 smoke test & Ollama local GPU load confirmed)
- M1-fix: Backend core (auth middleware, AST import check, pytest.ini)
- M2: Real coding agent (paths, permissions, runner, routes, daily cap, integration test)
- M3: Frontend (token auth, coding-agent stream/approve/project picker, build, screenshots, restyling)
- M4: One-command start (`start.ps1` / `stop.ps1`) + README
- DESIGN.md Part 1: tokens, fonts, icons, ambient background, glass sidebar, all 5 pages rewritten
- DESIGN.md Part 2: Dashboard — complete
- DESIGN.md Part 3: Coding Agent — complete (project dropdown fixed, uses api client + token)
- DESIGN.md Part 4: Jarvis/Projects/Settings — complete

## Next
- All DESIGN.md parts implemented and verified
- Open in agent navigation fixed (Dashboard → Coding Agent with project selection)
- File upload endpoint verified working (backend + frontend integration complete)
- **Coding Agent file attachments added** — uses same `/api/v1/jarvis/upload` endpoint, Paperclip icon, preview with remove button, filenames included in task prompt
- All 15 Playwright DOM checks pass
- Build passes cleanly

## S1-S8 Frontend Enhancements (2026-11-17)

- [x] S1: Project parsing fixed — `api.getProjects()` unified across Dashboard/Projects/CodingAgent; dropdown has at least one option (DOM check added)
- [x] S2: `nvidia-ml-py` installed in backend venv; GPU metrics return VRAM numbers for RTX 5060 Ti; `psutil.cpu_percent()` primed at startup so CPU is not stuck at 0
- [x] S3: Status dots — solid fill + 3px soft halo, always visible; pill background lighter than the dot (`.pill` uses `--bg-2`, dot uses `currentColor` + `box-shadow`); same in sidebar footer
- [x] S4: Grid — 20px gap between every row and column of cards (`--grid-gap: 20px`), no touching borders (DOM check: gap >= 20px)
- [x] S5: Pills hold one short label; details (model name, "cloud handoff disabled") moved to muted `.pill-detail` line below
- [x] S6: Metric tiles — "unavailable" states use small muted `.stat-unavailable` text, never the big-number `.stat-value` style
- [x] S7: Impeccable rules applied — duplicate `EventIcons`/`EventColors` maps deduplicated to module scope
- [x] S8: Coding Agent features — "Approve all permissions once" checkbox in approval modal (sessionStorage), auto-approve bypasses modal when enabled; `.event-stream` auto-scrolls internally (overflow-y:auto) rather than the whole page
- [x] All 21 Playwright DOM checks pass
- [x] Backend tests: 53 passed, 1 skipped, 2 deselected
- [x] Screenshots regenerated: `docs/screens/` (dashboard-1440/2560/390, coding-agent-1440, jarvis-1440, projects-1440, settings-1440)
- [x] **NEEDS HUMAN VISUAL REVIEW** — screenshots captured at all required viewports; design changes verified via DOM checks only, never claimed to look good

## Commits
- `dbc3995` S1: Fix project parsing in Dashboard/Projects/CodingAgent, unify via api.getProjects(), add dropdown option check
- `328fc42` S2: Install nvidia-ml-py, prime psutil CPU percent at startup
- `925d914` S3: Status dots with solid fill + 3px halo, pill background lighter than dot
- `cd4ada7` S4-7: grid 20px gap, single-label pills with detail below, muted metric-unavailable states, dedupe event maps
- `48298b5` S8: Coding Agent — auto-approve-all checkbox, dedupe event maps, event-stream auto-scroll CSS
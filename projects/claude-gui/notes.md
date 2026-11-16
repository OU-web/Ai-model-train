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

## Next
- M5: Jarvis hardening (model unload, free-VRAM check, restart procedure)
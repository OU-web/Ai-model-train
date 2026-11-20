# claude-gui: build plan and working protocol (v2)

Project folder: `projects/claude-gui`. Backend: Python + FastAPI (`backend/`). Frontend: React + Vite (`frontend/`, already written, not yet verified).
This file is the source of truth. Read it at the start of every session. Always reply in English.

## Working protocol
1. Work on the first milestone with unchecked boxes. Do not start the next one until this one is committed.
2. Write files in small pieces (under ~120 lines each). If a file write fails or looks garbled, re-check the file on disk before continuing.
3. Do not rewrite files that already work unless a test fails.
4. Run the milestone's "Done when" commands. Max 3 fix attempts per failure, then stop and report the exact error.
5. When all pass: tick the boxes here, `git add -A && git commit -m "<milestone>: <summary>"`.
6. After each milestone, report in 5 lines or fewer, then continue only if told to.

## Hard rules
- Jarvis (local chat) is local-only: Ollama over HTTP. No Claude, no FreeLLMAPI, no automatic cloud fallback.
- The coding agent is a separate package. Jarvis modules must never import it (enforced by an import-based test, not word matching).
- Server binds to 127.0.0.1 only. Every /api request needs a startup-generated token header and an allowed Origin; reject everything else.
- Never print or read secrets: do not run `cat .env`, `type .env`, `env`, `printenv`. Settings endpoints return masked values only.
- Agent file access is limited to `projects/<name>/`; resolve paths and verify they stay inside (including `..` and symlinks).
- Ask before deleting files or running destructive commands.
- Do not weaken a test to make it pass. If a test is wrong, say why and fix it properly.

## Time budget (target: 3 hours total)
Cleanup+M1 fix 20 min | M2 60 min | M3 35 min | M4 25 min | M5 25 min | final end-to-end test 15 min

## M0: Verify what exists  [done]
- [x] smoke test returns a reply through the gateway
- [x] qwen3:8b loaded on GPU (about 5.5 GB VRAM)

## M1-fix: finish backend core (5 tests exist and pass)
- [x] Add `pytest.ini` with `asyncio_default_fixture_loop_scope = function`
- [x] Confirm token + Origin middleware exists and covers every /api route; add `tests/test_auth.py`: no token -> 401/403, wrong token -> 401/403, bad Origin -> 403, valid token -> 200
- [x] Replace word-matching in `test_no_cloud_imports` with an AST import check (jarvis route, jarvis service and ollama_client must not import `claude_agent_sdk`, `anthropic`, or the agent package) and a check that they contain no gateway URL/port
- [x] Tests: settings route returns masked secrets only; metrics route works with no GPU (null-safe)
Done when: `python -m pytest -q` passes with no warnings about loop scope.

## M2: Real coding agent
Files: `app/agent/paths.py`, `permissions.py`, `runner.py`, `app/routes/agent.py`. Remove the old `services/coding_agent.py` and `routes/coding_agent.py` (one agent module only). Read `frontend/src/lib/api.ts` first and match its endpoints; do not change the frontend to fit the backend.
- [x] paths.py: `resolve_project(name)` stays inside `projects/`; `is_inside(project, path)`; tests for "..", absolute paths, symlink escape
- [x] permissions.py: Read/Glob/Grep/Skill allowed; Write/Edit allowed ONLY if the target path is inside the project; Bash asks the GUI (show the exact command); everything else denied. Approvals keyed by `tool_use_id` and owned by the task
- [x] runner.py: use `ClaudeSDKClient` (verify `can_use_tool` requirements against the installed SDK; if it needs streaming mode, use it). Options: `cwd=<project>`, `setting_sources=["project"]`, `allowed_tools` including `Skill`, `env=` gateway env from `.env`, `max_turns` capped. Extract text from AssistantMessage content blocks. Push events to an `asyncio.Queue`
- [x] routes: `POST /api/agent/run`, `GET /api/agent/stream/{task_id}` (SSE), `POST /api/agent/approve`, `GET /api/projects`
- [x] In-memory daily task cap that resets on calendar-day change
- [x] Tests: path tests (offline); approval flow with a fake client; outside-project write denied; ONE real integration test through the gateway (creates a file in a temp project; asking "list your skills" mentions `cinematic-web`)
Done when: `python -m pytest -q` passes including the real integration test.

## M3: Frontend (already written: verify, do not rebuild)
- [x] `npm install` and `npm run build` pass (fixed: JSX in .ts -> renamed to .tsx, added index.html, added build/dev scripts)
- [x] Pages work against the real backend: Dashboard, Jarvis chat (streams), Coding Agent (project picker, live stream, approval prompt), Settings
- [x] Frontend sends the token (X-API-TOKEN from GET /api/v1/session) and shows a clear error when the backend, Ollama, or the gateway is down
- [x] Playwright screenshots at 1440px and 390px saved to `docs/screens/`; fix layout breaks. Visual polish with cinematic-web / design-taste-frontend / impeccable only if time remains
Done when: build passes and screenshots show no broken layout.

## M4: One-command start
- [x] `start.ps1` launches backend + frontend and prints the URL; `stop.ps1` stops both
- [x] README: install, `.env` setup, start, troubleshooting (Ollama down, gateway down, GPU memory)
Done when: a fresh terminal -> `./start.ps1` -> GUI loads -> chat and agent both work.

## M5: Jarvis hardening
- [x] Model unload after idle (`keep_alive`), model name configurable
- [x] Free-VRAM check before loading; smaller-model setting when low (via `JARVIS_VRAM_THRESHOLD_MB`, `JARVIS_SMALL_MODEL`)
- [x] Documented restart procedure; manual restart test passes
Done when: tests pass and the manual restart test succeeds.

## Later (separate plans)
Voice (wake word, speech to text, spoken replies), local computer actions with a whitelist, explicit "hand off to Claude" with confirmation and caps.

## M6: Autonomy modes + file upload (backend only; do not touch the frontend)
STATUS: autonomy.py, denylist.py, checkpoint.py and uploads.py already exist; permissions.py, runner.py and routes/agent.py were changed. Missing: tests for denylist (30+ cases), uploads, checkpoint and the two routes. Verify each item with a test before ticking it; do not rewrite files that already work.
Rules: small files (under ~150 lines each), write each file once, never use python -c, run tests only with
`python -m pytest projects/claude-gui/backend -q`. Pin new dependencies in backend/requirements.txt
(python-multipart, pypdf, python-docx are already installed).
- [ ] `app/agent/autonomy.py`: enum AutonomyMode (ask, auto, unrestricted) and a parser that defaults to ask.
      The task request gets `autonomy` (default "ask"), `confirm_unrestricted` (bool, default false) and `attachments` (list of relative paths).
      unrestricted WITHOUT confirm_unrestricted=true -> HTTP 400. Tests for every combination.
- [ ] `app/agent/denylist.py`: `check_bash(command, project_dir) -> (allowed: bool, reason: str)` for auto mode. Block: recursive/forced
      delete (rm -rf, del /s, rmdir /s, Remove-Item -Recurse), disk and format tools (format, diskpart, mkfs, dd), registry edits (reg add/delete,
      Set-ItemProperty on HKLM/HKCU), shutdown/restart, encoded or hidden PowerShell (-enc, -EncodedCommand, -WindowStyle Hidden),
      download-and-run pipes (curl|sh, iwr|iex, Invoke-Expression), network to non-local hosts (curl, wget, Invoke-WebRequest, Invoke-RestMethod,
      nc, ssh, scp, ftp to anything but 127.0.0.1/localhost), git push --force, any absolute path or `..` that resolves outside the project,
      and any reference to .env files. Allow normal dev commands (npm, python -m pytest, pip install, git status/add/commit/diff, dir, ls, type on project files).
      At least 30 test cases: both blocked and allowed, including tricky ones (quotes, && chains, mixed case, variable-style tricks).
- [ ] `permissions.decide(...)` takes the autonomy mode: ask = today's behaviour; auto = Bash runs without asking if check_bash allows it, otherwise deny with
      the reason; edits/reads stay limited to the project; unrestricted = allow everything. Existing tests keep passing.
- [ ] `runner.py`: map autonomy to ClaudeAgentOptions. Confirm the valid permission_mode values by reading the installed claude_agent_sdk source
      with Read/Grep (not python -c). unrestricted uses the bypass mode only when confirm_unrestricted is true.
- [ ] `app/agent/checkpoint.py`: before every run, in all modes, `git add -A -- projects/<name>` and commit "checkpoint: before agent run <task_id>"
      (allow-empty) in the workspace repo. Emit event `checkpoint` {commit} on success; if git is missing, the identity is not set or it fails, emit
      `checkpoint_failed` {reason} and continue. Never stage .env files. Test with a temporary git repo.
- [ ] `app/agent/uploads.py` and `POST /api/v1/coding-agent/upload` (multipart: project + files): saves to projects/<name>/inputs/. Sanitise names
      (strip any directory part, reject empty names, Windows reserved names CON PRN AUX NUL COM1-9 LPT1-9, trailing dots/spaces, max 100 chars;
      de-duplicate with a numeric suffix). Limits: 10 files, 25 MB each (count bytes while streaming, delete partial files on failure).
      Block .exe .dll .msi .bat .cmd .ps1 .scr .vbs .com .lnk. For .pdf (pypdf) and .docx (python-docx) also write <name>.txt with the extracted text.
      Response: list of {name, path (relative to the project), size, text_path or null}. Tests: traversal names (..\..\x, C:\x, /etc/passwd),
      reserved names, size and count limits, blocked types, docx extraction (create the sample in the test), duplicate names.
- [ ] Task prompt: validated `attachments` paths (must resolve inside projects/<name>/inputs/) are appended as "Attached files are in inputs/: <list>".
- [ ] Every route is covered by the existing token + Origin + Host checks; add tests for the two new routes (no token -> 401).
Done when: `python -m pytest projects/claude-gui/backend -q` passes and everything above is committed.



## M7a: Usage backend, settings, Pro guard (backend only; do not touch the frontend)
Rules: small files (under ~150 lines each), write each file once, never use python -c, run tests only with
`python -m pytest projects/claude-gui/backend -q`. Use stdlib sqlite3 (no new database dependency). Pin any new dependency in backend/requirements.txt.
Already in the repo from the M7 pack (do not rewrite them; wire them up): `tools/statusline_bridge.py`, `tools/setup-claude-pro.ps1`,
`backend/app/usage/claude_status.py`, `backend/tests/test_statusline_bridge.py`, `backend/tests/test_claude_status.py`.
Background: plain `claude` = FreeLLMAPI (unchanged). `claude-pro` = the user's Claude Pro login in its own profile folder
(%USERPROFILE%\.claude-pro). The status line bridge writes data/claude_status.json and data/claude_sessions.json after each claude-pro message.
The GUI agent stays on FreeLLMAPI on purpose: Anthropic's docs tell developers building on the Agent SDK to use API keys, not Claude.ai logins.
- [x] `app/settings_store.py`: Pydantic `AppSettings` (extra="forbid" everywhere) with defaults:
      gateway_url "http://127.0.0.1:31415" (http only, host 127.0.0.1 or localhost, port 1-65535);
      agent: model "auto" (regex ^[A-Za-z0-9._:/-]{1,80}$), default_autonomy ask|auto|unrestricted (default "ask"), max_turns 1-200 (40),
      daily_run_cap 1-1000 (100), checkpoint_skip_mb 1-100 (5);
      jarvis: model (regex ^[A-Za-z0-9._:-]{1,80}$, default "qwen3:8b"), context_length 2048-32768 (8192), keep_alive_min 0-120 (5), free_vram_for_resolve (true);
      usage: pro_price_inr null or 0-100000 (null), calling_budget_inr 0-1000 (300), warn_pct 50-100 (80), history_days 7-365 (90).
      Stored in projects/claude-gui/data/settings.json, written atomically (temp file + os.replace). A missing or corrupt file loads the defaults and is
      left alone until the next save. No field may hold a secret: a test fails if any field name contains token, key, secret or password.
- [x] Routes: GET /api/v1/settings, PUT /api/v1/settings (whole object, returns what was saved), POST /api/v1/settings/reset.
      Saving default_autonomy "unrestricted" needs `confirm_unrestricted: true` in the PUT body, otherwise 400. The existing token + Origin + Host checks apply.
      Tests: no token -> 401, bad Origin -> 403, out-of-range value -> 422 with a readable message, unknown key -> 422.
      The runner reads model, max_turns, daily_run_cap and checkpoint_skip_mb from the store (falling back to today's constants).
- [x] `app/usage/db.py`: SQLite at data/usage.db (WAL mode). Tables
      agent_runs(task_id PK, session_id, project, title, autonomy, started_at, ended_at, status, num_turns, input_tokens, output_tokens,
      cache_read_tokens, cache_write_tokens, denials, checkpoint_sha) and jarvis_replies(id PK, ts, model, prompt_tokens, output_tokens, eval_ms).
      Helpers: record_agent_run, record_jarvis_reply, per_day(...) that returns one value per local calendar day with missing days as 0, purge(history_days).
      Tests with a temporary database.
- [ ] Recording: when an agent run ends, record it. Take usage from the SDK's ResultMessage; confirm its field names by reading the installed
      claude_agent_sdk types with Read/Grep. status = finished | failed | cancelled | limit; denials = number of tool_denied events.
      Jarvis: when Ollama's final chunk arrives (done: true), record prompt_eval_count, eval_count and eval_duration (ns -> ms). Tests with fakes.
- [x] Pro guard, `app/usage/auth_probe.py`: run `claude auth status` (it prints JSON) with the same environment the runner gives the SDK, timeout 10 s,
      cached 10 min. Read ONLY `authMethod`, `configDirectory` and whether the exit code was 0; never log or return the raw output.
      Before each agent run: if authMethod is "claude.ai" or "oauth_token" (subscription logins), refuse the run with the message
      "The GUI agent would use your Claude Pro login. It stays on FreeLLMAPI on purpose; check that plain claude still points at FreeLLMAPI."
      If `claude` is missing or the probe fails or times out, do not block: log a warning and report "unknown".
      No app code reads ANTHROPIC_* variables through os.environ (a test greps app/ for that).
      Tests with a fake subprocess: claude.ai -> blocked, oauth_token -> blocked, third_party / api_key -> allowed, timeout -> allowed + unknown.
- [x] Sources (each in its own small module, each failing soft):
      `app/usage/system.py` extends services/metrics.py (do not duplicate it): disk free for the workspace drive (shutil.disk_usage), GPU
      temperature and utilisation via pynvml when present (None otherwise).
      `app/usage/gateway.py`: TCP connect to the host:port of gateway_url, 1 s timeout -> online/offline + latency in ms. Never sends the key.
      Optional extra: GET <gateway_url>/api/analytics/summary?range=24h with no key and a 2 s timeout. First check the real response once with
      `curl http://127.0.0.1:31415/api/analytics/summary?range=24h`; if it is JSON, pass through only numeric totals (requests, success rate,
      tokens, estimated savings) and record a fixture from it for the tests; on 401/404/error hide those numbers.
      `app/usage/ollama.py`: GET http://127.0.0.1:11434/api/ps -> loaded models (name, size_vram, expires_at); unload = POST /api/generate
      {"model": name, "keep_alive": 0}; route POST /api/v1/jarvis/unload {model}. When jarvis.free_vram_for_resolve is true, a background task
      checks every 30 s for a process named Resolve.exe (psutil) and unloads loaded models once per Resolve session.
      Tests: local socket server for the gateway, mocked HTTP for Ollama, a fake process list for Resolve.
- [x] `GET /api/v1/dashboard?range=today|7d|30d` returns everything the page needs in one JSON:
      claude_pro (claude_status.read_all: both windows, stale flag, sessions, est. API value), freellmapi (gateway status, runs, tokens, per_day,
      finished/failed/denied, optional analytics), jarvis (ollama up, loaded models, replies, tokens, tokens per second, per_day),
      pc (cpu, ram, gpu, vram, gpu temperature, disk), spend (pro_price_inr or null, calling_spent_inr 0, calling_budget_inr, other_inr 0),
      recent_runs (last 10, with checkpoint flag), pro_sessions (last 10). One broken source becomes {"error": "..."} in its own part, never a 500.
      Tests with a seeded database and fixture files.
- [x] Undo, part 2 (M6 leaves files the run created): checkpoint.py also writes a manifest data/checkpoints/<task_id>.json with the relative paths
      in the project at checkpoint time (skip .git, node_modules, .venv, __pycache__).
      GET /api/v1/coding-agent/undo/{task_id}/preview -> {restore: [changed tracked files], new_files: [present now, not in the manifest]}.
      POST undo gains `remove_new_files` (default false): new files are MOVED to data/trash/<task_id>/<same relative path>, never deleted;
      nothing outside the project; at most 500 files. Tests: preview lists a created file; undo with the flag moves it and restores tracked files;
      without the flag nothing moves.
- [x] Open in Claude Code: POST /api/v1/launch/claude-code {project, account: "pro" | "free"} opens a NEW console window in that project
      folder running `claude-pro` or `claude` interactively. Windows only: subprocess with list arguments
      (cmd.exe /c start "" /D <dir> cmd.exe /k claude-pro), no shell=True, no other arguments. The project must pass resolve_project.
      Other systems -> 501. Tests mock Popen and check the exact arguments.
- [x] GET /api/v1/settings/status -> {pro: auth_probe for the claude-pro profile (CLAUDE_CONFIG_DIR=%USERPROFILE%\.claude-pro and ANTHROPIC_*
      removed from the child environment), free: auth_probe for plain claude, bridge: {installed, updated_at}, ollama_models: names from /api/tags}.
      Same rule: methods only, never raw output.
Done when: `python -m pytest projects/claude-gui/backend -q` passes (including the two test files from the pack) and everything above is committed.

## M7b: Frontend: new design, Dashboard and Settings (frontend only; uses the M7a routes)
Rules: port, do not restyle. `design-reference/` is the source of truth: agent-workspace.html and jarvis.html (DESIGN_V2.md), plus
dashboard.html and settings.html (this milestone). Small components, lucide-react icons, no new UI framework, no chart library (the
mini charts are plain SVG). Build only with `cd projects/claude-gui && npm run build`.
- [ ] Everything in DESIGN_V2.md: AppShell, Sidebar, TopBar with AutonomyToggle (Unrestricted asks to confirm and shows a red banner),
      Transcript, StepsCard, Composer with attach (button, drag and drop, paste, chips, 10 files x 25 MB, upload first, then send the returned
      paths), RightPanel with CheckpointCard and Undo.
- [ ] Navigation: the sidebar gets the 4-item nav from dashboard.html (Agent, Jarvis, Dashboard, Settings) on every page, aria-current on the
      active item. Hash routes #/agent, #/jarvis, #/dashboard, #/settings (no router dependency). Footer status dots: Ollama model, gateway,
      "Claude Pro - NN% of 5-hour limit" (from /api/v1/dashboard).
- [ ] Dashboard page, as in dashboard.html. Fetch /api/v1/dashboard when the page opens, every 30 s while the tab is visible
      (document.visibilityState) and on Refresh; range control Today / 7 days / 30 days.
      Cards: Claude Pro (big % of the 5-hour limit, 5-hour and weekly meters, reset time and countdown, sessions, lines changed, est. API
      value, "Open Claude Code" -> launch route with account "pro"), Claude Code sessions, FreeLLMAPI, Jarvis ("Free VRAM" -> unload route),
      This PC, Recent agent runs (Undo opens a preview dialog listing files to restore and new files, a checkbox "Also move new files to
      trash", then confirm), Spend this month.
      Meters: fill colour by severity (accent below 70%, #e8853d from 70%, #e5534b from 90%) AND a text label ("Near limit", "At limit");
      the track is the same hue at 16% opacity; role="meter" with aria-valuenow.
      Mini charts: one series, past days #3a414d, today in the accent, bars at most 24 px wide with 4 px rounded tops, a hover tooltip per bar
      (day and value), and a visually hidden table with the same numbers for screen readers.
      States: loading skeleton; "No data yet: run claude-pro once" when the bridge files are missing; a "stale" note after 6 h;
      "Window reset: send a message in claude-pro to refresh" when state is "reset"; gateway offline; Ollama not running; a part with
      {"error"} shows one line in its card and the other cards still render.
- [ ] Settings page, as in settings.html: sections Accounts, Coding agent, Jarvis, Usage and budget, Integrations (disabled, tagged M9 /
      M11 / M17) and Security (read only). Labels above inputs; client checks mirror the backend ranges; the save bar shows the number of
      unsaved changes and sticks to the bottom of the window while there are any; Discard restores the loaded values; a 422 shows its message
      under the field. Choosing Unrestricted as the default opens the same confirm dialog and sends confirm_unrestricted.
      Accounts uses /api/v1/settings/status (Logged in / Not set up / Unknown). No key is ever shown.
- [ ] Acceptance (DOM checks; a human reviews the looks): at 1440x900 the sidebar is 264 px and the agent page keeps 264 / flexible / 340;
      at 390 px wide the dashboard cards stack, there is no horizontal page scroll and the runs table scrolls inside its card; every
      icon-only button has an aria-label; fonts resolve to IBM Plex Sans and IBM Plex Mono. If Playwright is available, save screenshots of the
      four pages at 1440x900 and 390x844 to docs/screens/; otherwise list the pages for the human to screenshot.
Status (2026-11-20, request 6880 M7c): the top-level M7b items stay unticked because not every sub-point is covered by a test. Verified by run: pytest 455 passed, 1 skipped, 2 deselected, 4 xfailed; `npm run build` passed; Playwright 54 passed. Covered by M7c tests: Composer drag-and-drop and paste (one chip each, upload sent); 264 / flexible / 340 agent columns at 1440x900; aria-label on icon-only buttons; a real focus-visible check per enabled button; Dashboard Online, Offline, error banner with Retry, no-data, stale, gateway-offline, Ollama-down and {error} states; Settings Integrations (3 rows) and Security (3 rules). Earlier M7b coverage still holds: sidebar 264 px; IBM Plex Sans body font; no horizontal scroll at 390; footer status dots; Settings unsaved count, Discard, 422 under the field, Unrestricted confirm; Accounts shows no key; Undo sends remove_new_files; attach chip; approval Allow. Screenshots regenerated at 1440x900 and 390x844 in frontend/docs/screens/. Still not covered by a test: Dashboard loading skeleton, reset state, mini-chart tooltips and hidden tables, role=meter attributes, runs table scroll inside its card, aria-current, the 10-file / 25 MB composer limit, Coding agent / Jarvis / Usage Settings sections, IBM Plex Mono resolution. See notes.md "M7c".
Done when: the frontend build passes, `python -m pytest projects/claude-gui/backend -q` still passes, and the work is committed. Committed under request 6880 (commit `feat(claude-gui): M7b dashboard, settings, design port`, tag `v5-m7b`).

Not in M7, on purpose: per-token counts for Claude Pro. Claude Code's transcript files are an internal format that changes between
versions; its documented export route is OpenTelemetry, which can be added later if wanted. The GUI agent never runs on the Pro login.

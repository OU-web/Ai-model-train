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

## M6: Autonomy modes + file upload (backend only; do not touch the frontend)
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

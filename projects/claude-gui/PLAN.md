# claude-gui: build plan and working protocol

Project folder: `projects/claude-gui`. Backend: Python + FastAPI. Frontend: React + Vite.
This file is the source of truth. Read it at the start of every session.

## Working protocol (follow exactly)
1. Find the first milestone with unchecked boxes. Work ONLY on that milestone.
2. Do not rewrite files that already work unless a test fails.
3. Run the milestone's "Done when" commands. Fix failures (max 3 attempts per failure).
4. When all pass: tick the boxes in this file, `git add -A && git commit -m "<milestone>: <summary>"`, then stop.
5. Report in 5 lines or fewer: what was built, command results, anything unresolved.
6. If blocked after 3 attempts, stop and report the exact error. Do not guess or work around silently.

## Hard rules
- Jarvis (local chat) is local-only: Ollama over HTTP. No Claude, no FreeLLMAPI, no cloud fallback, ever.
- The coding agent is a separate module. Jarvis modules must never import it.
- Server binds to 127.0.0.1 only. Every /api request needs a startup-generated token header and an allowed Origin. Reject everything else.
- Secrets live in `.env` (gitignored). No endpoint ever returns a secret; settings show masked values.
- Agent file access is limited to `projects/<name>/`; resolve and verify paths stay inside it.
- Ask before deleting files or running destructive commands.

## Known corrections to the current code
- `coding_agent.py` currently uses `max_turns=1` and `allowed_tools=[]`: that is a text-only responder, not a coding agent. It also loads no CLAUDE.md or skills, because the SDK loads no filesystem settings by default.
- G0 ("pong" test) and the local model check were never confirmed. Do M0 first.

## M0: Verify what exists
- [x] `python src/smoke_test.py` prints `RESULT: pong` and FreeLLMAPI Analytics shows +1 request
- [x] `ollama ps` shows `100% GPU` for qwen3:8b with `OLLAMA_CONTEXT_LENGTH=8192`
- [x] Results recorded in `notes.md`
Done when: all three recorded as pass. If either fails, stop and report.

## M1: Backend core
- [ ] FastAPI app entry point, 127.0.0.1 binding, token + Origin check middleware
- [ ] `GET /api/health`, `GET /api/ollama/status`, `GET /api/metrics` (CPU, RAM, GPU via pynvml; null-safe)
- [ ] `POST /api/jarvis/chat` streaming (SSE) via the existing Ollama client
- [ ] `GET/PUT /api/settings` (masked secrets, allowlisted keys only)
- [ ] pytest: each route (Ollama mocked), auth rejected without token, `tests/test_no_cloud.py` asserts the Jarvis modules do not import `claude_agent_sdk`, `anthropic` or `coding_agent` and contain no gateway URLs
Done when: `pytest` passes.

## M2: Real coding agent (small files, each under ~120 lines)
Files: app/agent/paths.py, permissions.py, runner.py, app/routes/agent.py (no other coding_agent.py)
- [ ] paths.py: resolve_project(name) stays inside projects/; is_inside(project, path); tests for "..", absolute paths, symlink escape
- [ ] permissions.py: Read/Glob/Grep/Skill allow; Write/Edit allow ONLY if file_path resolves inside the project, else deny; Bash asks the GUI and shows the command; all else deny. Approvals keyed by tool_use_id, owned by task_id
- [ ] runner.py: use ClaudeSDKClient (verify can_use_tool requirements); options: cwd, setting_sources=["project"], allowed_tools incl. Skill, env=gateway env, max_turns. Read text from AssistantMessage content blocks. Stream events via an asyncio.Queue
- [ ] routes: POST /api/agent/run, GET /api/agent/stream/{task_id} (SSE), POST /api/agent/approve, GET /api/projects
- [ ] daily cap resets on calendar-day change and survives restart
- [ ] tests: path tests (offline); approval flow with a fake client; one real integration test (creates a file in a temp project; "list your skills" mentions cinematic-web); outside-project write is denied
Done when: pytest passes including the real integration test.

## M3: Frontend
- [ ] Vite + React + TypeScript, API client sending the token
- [ ] Pages: Dashboard (GPU/RAM, Ollama, gateway status, today's request count), Jarvis chat, Coding Agent (project picker, live stream, approval prompts), Settings
- [ ] Built using the workspace skills: cinematic-web, design-taste-frontend, impeccable (these double as a test of the skills)
- [ ] Playwright screenshots at 1440px and 390px saved to `docs/screens/`
Done when: `npm run build` passes and screenshots show no broken layout.

## M4: One-command start
- [ ] `start.ps1` starts backend + frontend and prints the URL; `stop.ps1` stops them
- [ ] README: install, configure `.env`, start, troubleshoot (Ollama down, gateway down, GPU memory)
- [ ] App shows a clear error state when Ollama or the gateway is unavailable
Done when: fresh terminal -> `./start.ps1` -> GUI loads -> both chat and agent work.

## M5: Jarvis hardening
- [ ] Model unload after idle (`keep_alive`), configurable model name
- [ ] VRAM check before loading; fall back to a smaller model setting if free VRAM is low
- [ ] Survives a Windows restart (documented start steps)
Done when: tests pass and a manual restart test succeeds.

## Later (separate plans, not now)
Voice (wake word, speech to text, spoken replies), local computer actions with a whitelist, explicit "hand off to Claude" with confirmation and caps.

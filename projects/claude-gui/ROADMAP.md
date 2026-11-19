# claude-gui roadmap v3 (everything requested, in build order)

Estimates are active hours with a free model; add 30-50% for stalls. Each milestone ends with tests + a git tag.

## M6 Backend: autonomy modes + file upload (1.5-2.5 h) — DONE (see notes.md "M6 Verification")
- `autonomy` field on POST /task: ask | auto | unrestricted.
  - ask: current behaviour (approval prompts for Bash).
  - auto: no prompts. Edits only inside the project. Bash runs without asking but a deny-list blocks destructive or
    exfiltrating commands (recursive delete, format/disk tools, registry edits, shutdown, encoded PowerShell, download-and-run
    pipes, curl/wget/Invoke-WebRequest to non-local hosts, git push --force) and paths outside the project.
  - unrestricted: permission_mode bypassPermissions, no path or command limits. Needs an explicit confirmation from the UI.
  - Every run (all modes) first saves a git checkpoint of the project (commit), so any run can be undone.
- POST /upload (multipart): saves to projects/<name>/inputs/, sanitises names, 10 files x 25 MB, blocks executables
  (.exe .dll .msi .bat .cmd .ps1 .scr) unless Unrestricted; extracts text from PDF/DOCX to a .txt beside the file so any model can read it.
  Images are only useful with a vision-capable model.
- Tests: deny-list cases, upload name sanitising and size limits, checkpoint created, outside-path still denied in auto.

## M7 Frontend: port the new design (3-5 h)
Port design-reference/ per DESIGN_V2.md; wire attach files, autonomy toggle (with confirmation), sessions list, live steps card.

## M8 Desktop app (2-4 h)
Electron shell (Node only; avoids Python 3.14 compatibility risk): spawns the backend, waits for health, opens a native
window (custom title bar), tray icon, desktop shortcut, single-instance lock, stops the backend on exit. Backend serves the
built frontend, so no Vite dev server. Installer via electron-builder is optional and will trigger a Windows SmartScreen
warning because it is unsigned. Trade-off: Electron uses about 150-300 MB of RAM; your RAM is tight (16 GB).

## M9 Obsidian link (1-2 h)
Settings: vault folder path. Jarvis tools: search notes, read a note, append to a note or today's daily note, open a note in
Obsidian via obsidian:// links. Plain file access, no plugin needed. Limits: only inside the vault, never touches .obsidian/,
writes are append-only into a "Jarvis/" folder unless confirmed.

## M10 Jarvis brain and tools (2-4 h)
Our own local tool-calling loop on qwen3:8b (Ollama), built into the existing Jarvis service: timer, notes (M9), open a project,
project status (reads notes.md), system status, and the explicit "ask_claude" hand-off (confirmation + daily cap).
Conversation memory in SQLite. Borrow ideas, not code, from the OpenJarvis projects.

## M11 Voice, free and local (3-6 h; the riskiest)
Wake word (openWakeWord), speech to text (faster-whisper or whisper.cpp), text to speech (Piper or Kokoro), voice activity detection,
push-to-talk hotkey as fallback. RTX 50-series compatibility of the GPU libraries is uncertain: fall back to CPU Whisper small. Keep VRAM free while DaVinci Resolve is open.

## M12 Final integration (2-3 h)
Autostart option, tray controls, restart-survival test, README, backup of settings, tag v1.0.

## Order I recommend
M6 -> M7 (fixes what you see now) -> M8 (desktop app) -> M10 + M9 (Jarvis + Obsidian) -> M11 (voice) -> M12.
Total about 15-25 active hours over 3-5 sessions.

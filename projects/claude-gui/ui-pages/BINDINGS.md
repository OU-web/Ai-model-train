# claude-gui UI pages: what each element is wired to

These 4 files ARE the UI. Convert each one to its React page by copying the markup (same elements, same inline styles,
same order) and replacing the sample text with live data. Do not redesign, re-space or swap fonts.
Shared shell: the sidebar (brand, 4-item nav, footer status dots) is identical on every page; make it one component.

## agent.html  (route #/agent)
- Sidebar "+ New session": clears the thread, keeps the selected project.
- TODAY list: recent runs (title, project, status). Green dot = running, grey = done, red = failed. Click = reopen that run's events.
- PROJECTS list: projects from the backend. Click = select project for the next session (shown in the header breadcrumb).
- Header breadcrumb: `<project> / <session title>` (title = first line of the task). Ask/Auto/Unrestricted = autonomy
  (Unrestricted asks to confirm and shows a red banner). "Checkpoint" button = create a checkpoint now.
- Thread: user bubble (task text + attached file names), "Thought for Ns", agent text, steps card
  (header "WORKING · STEP n OF m" with spinner while running, one row per tool call: tick/arrow, tool, path, +lines, note),
  command output block, streaming cursor on the last agent text. Empty state when no session.
- Composer: file chips (from upload), textarea, attach (button + drag-drop + paste), mic (disabled until M11),
  "<mode> · FreeLLMAPI" label, round send. Ctrl+Enter sends. Approval requests appear as a card in the thread.
- Right panel: tabs Files (project tree, new/changed marks) / Changes N (diff since checkpoint) / Preview (selected file, read only).
  Bottom card: last checkpoint time + Undo (preview dialog, "also move new files to trash").

## jarvis.html  (route #/jarvis)
- Pills: "Local only · <ollama model>" (dot = Ollama up), wake word pill (shows "coming in M11" until voice exists).
- Orb state label: IDLE / LISTENING / THINKING / SPEAKING; waveform bars animate only while listening or speaking.
- Conversation: Jarvis chat messages (streamed), scrolls inside its area.
- Chips: send that prompt. "Ask Claude… (uses tokens)" hands the message to the coding agent (FreeLLMAPI) and says so.
- Composer: attach, text input, mic (disabled until M11), send.
- Right panel: LINKED VAULT · OBSIDIAN (placeholder card "Connect your vault in M9" until M9), RECENT = Jarvis actions log.

## dashboard.html  (route #/dashboard)  -> GET /api/v1/dashboard?range=
Claude Pro card (claude_pro), Claude Code sessions (pro_sessions), FreeLLMAPI (freellmapi), Jarvis (jarvis), This PC (pc),
Recent agent runs (recent_runs, Undo per row), Spend (spend). Range control = range param. Refresh = refetch.
Empty/error states keep the card layout and replace only the numbers with one muted line.

## settings.html  (route #/settings)  -> GET/PUT /api/v1/settings, GET /api/v1/settings/status
Every input maps 1:1 to the settings field with the same meaning as its label. Save bar hidden until something changes.
Accounts rows from /settings/status (Logged in / FreeLLMAPI · configured / Not set up / Unknown).

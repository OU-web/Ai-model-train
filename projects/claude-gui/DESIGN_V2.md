# claude-gui design v2: port the reference, do not restyle

The files in `design-reference/` (open them in a browser) are the single source of truth for layout, spacing,
colours, type and copy style. The job is to PORT them into the React app as components. Do not invent a new
layout, and do not "improve" values. Copy the exact CSS values; move inline styles into styles.css classes and
CSS variables. Accent colour = one variable (--accent, default #c8a15a).

## Reference -> components
- agent-workspace.html -> `AppShell` (3 columns: sidebar 264px, centre, right panel 340px)
  - `Sidebar`: brand, New session button, sessions grouped Today / Earlier (status dot, title, project, state), projects list,
    footer with live status dots (model, gateway).
  - `TopBar`: breadcrumb (project / session title), `AutonomyToggle` (Ask / Auto / Unrestricted), Checkpoint button.
  - `Transcript` (max-width 800px): `UserMessage` (right, with attachment names), `AssistantText` (with "Thought for Ns"),
    `StepsCard` (header "WORKING · STEP n OF m" + spinner; rows: check/spinner + tool name + target; collapsible mono
    output block), streaming cursor.
  - `Composer`: attachment chips, textarea "Add a follow-up...", attach button, mic button, model label, round send
    button; hint line. Ctrl+Enter sends.
  - `RightPanel`: tabs Files / Changes / Preview, file tree, diff card (+ green, - red), `CheckpointCard` with Undo.
- jarvis.html -> `JarvisPage`: `Orb` (idle / listening / thinking / speaking states by CSS class), `Waveform`, status pills
  ("Local only · model", "Wake word"), linked-vault panel (Obsidian notes read), suggestion chips including
  "Ask Claude... (uses tokens)" (the ONLY way to reach the cloud), footer note.
- Projects and Settings pages: reuse the same cards, borders and spacing; forms with labels above inputs.

## Event mapping (backend events -> UI)
assistant_text -> AssistantText paragraph | thinking -> "Thought for Ns" line | tool_use -> new step row (spinner)
tool_result -> that step becomes a check (red cross if is_error) | tool_denied -> amber step with the reason
approval_request -> modal (Ask mode only) with the exact command | task_completed/failed -> final message + status dot.

## Attach files (UI part; backend in ROADMAP M6)
Attach button + drag-and-drop onto the composer + paste. Show chips with name, size and a remove (x). Max 10 files, 25 MB each.
Upload first (POST /api/v1/coding-agent/upload), then send the task with the returned relative paths.

## Autonomy toggle
Ask = approval prompts (today's behaviour). Auto = no prompts inside the project. Unrestricted = no prompts and no path
limits: switching to it needs a confirmation dialog, and the top bar shows a red "Unrestricted" banner while active.
The task request carries `autonomy: "ask" | "auto" | "unrestricted"`.

## Quality rules
Respect prefers-reduced-motion. Every icon-only button has an aria-label. Text contrast >= 4.5:1. No unicode glyph icons in the
final app (use lucide-react); the reference uses a few glyphs (check mark, arrow) only for brevity.

## Acceptance (DOM checks; the model cannot judge looks, a human reviews screenshots)
- At 1440x900 the three columns measure 264 / flexible / 340 px; transcript column max-width 800px, centred.
- Composer is pinned to the bottom of the centre column; transcript scrolls independently.
- Status dots are 8px, filled, with the 3px halo. Fonts resolve to IBM Plex Sans and IBM Plex Mono.
- Autonomy toggle shows three options, exactly one active; "Unrestricted" shows a confirmation dialog.
- Screenshots (1440x900 and 390x844) saved to docs/screens/ for human review.

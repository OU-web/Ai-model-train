# claude-gui design spec

Goal: a private-institution, industrial-grade AI operations console. Calm, precise, dense where it matters,
cinematic in lighting and motion, never flashy. Think mission control, not a startup landing page.
Frontend only. Do not change backend code.

## Design tokens (put in one styles.css as CSS variables)
```css
:root {
  --bg-0: #06080b;  --bg-1: #0b0e13;  --bg-2: #10141b;  --bg-3: #171c25;
  --line: rgba(255,255,255,.07);  --line-strong: rgba(255,255,255,.12);
  --text-1: #eceff4;  --text-2: #a3acba;  --text-3: #7a8596;
  --accent: #c8a15a;  --accent-soft: rgba(200,161,90,.14);  --on-accent: #1a1305;
  --ok: #3fb27f;  --warn: #e0a43a;  --bad: #e5534b;  --info: #7fb0e8;
  --r-s: 8px;  --r-m: 12px;  --r-l: 18px;
  --shadow-card: 0 1px 0 rgba(255,255,255,.04) inset, 0 14px 34px -14px rgba(0,0,0,.65);
  --ease: cubic-bezier(.16,1,.3,1);
}
```
One accent only (brass). Status colours are used only for status. Text contrast must be at least 4.5:1.

## Typography
- UI: IBM Plex Sans. Data, commands, logs, IDs: IBM Plex Mono. Install `@fontsource/ibm-plex-sans` and
  `@fontsource/ibm-plex-mono` (bundled locally, no CDN). Fallback: system-ui, Consolas.
- Scale: page title 28/600, card title 13/600 uppercase tracking .08em in --text-3, body 14/400,
  big numbers 32/600 tabular-nums, mono 12.5. Text blocks max 72ch wide.

## Layout and depth
- App shell: left sidebar 248px, glass (rgba(11,14,19,.7) + backdrop-filter blur(16px), hairline right border).
  Content centred, max-width 1360px, padding 32px, 12-column grid, gap 20px. Nothing stretches edge to edge.
- Cards in one row always have equal height. Card: --bg-2, 1px --line border, --r-l, --shadow-card.
- Ambient light: body::before with two soft radial gradients (brass at top-left about 8%, ice-blue at top-right
  about 6%) plus a 3% opacity noise texture (inline SVG feTurbulence). Fixed, pointer-events none.
- Below 900px: sidebar collapses to a 64px icon rail; below 600px a bottom bar. No horizontal scroll at any width.

## Icons and status
- No unicode glyph icons. Use lucide-react (one icon set, 18px, stroke 1.75).
- Status pill: 8px dot + label. The dot is ALWAYS visible (solid colour with a 2px soft halo); "live" states pulse
  slowly (2.4s). Pills never have dark blobs behind the dot.

## Pages
**Dashboard ("Operations")**
- Header: title, current time, one pill "All systems nominal" or "Degraded: <what>", and a small "Local only" badge.
- Row 1: four equal status tiles: Coding agent, Jarvis, Model (Ollama + model name), Gateway. Each: dot, state,
  one line of detail.
- Row 2: left 8 cols "Recent activity" (this session's agent runs, newest first; purposeful empty state with a
  button "Start a run"); right 4 cols "Resources": CPU, RAM, VRAM as slim bars with numbers (GB) and a 60-second
  sparkline built from client-side samples.
- Row 3: "Projects" cards (name, type, last modified, "Open in agent" button). Remove the "Cloud handoff" card.
- GPU shows null today: show "GPU metrics unavailable" with a one-line reason instead of a blank circle, and check
  that the backend metrics code really uses pynvml (package nvidia-ml-py) when installed.

**Coding Agent**
- Two columns. Left, 400px, sticky: composer (project select, task textarea, max turns, Run button).
- The project select must load real projects. Check what GET /api/v1/projects returns (curl with Origin and token)
  and fix the frontend parsing. It needs a placeholder, a loading state, an empty state and an error state.
- Right: live run console. Header with task id, status pill, turn counter, elapsed time. Timeline of events:
  assistant text as readable paragraphs, tool calls as collapsed mono cards (name + short input, expand for detail),
  tool results truncated with "Show more", denials in amber, failures in red.
- Approval: a modal that blocks interaction, shows the exact command in a mono block, and has Deny (secondary)
  and Allow (accent) buttons; Esc = Deny; focus is trapped inside. Remove developer copy such as event-name lists.

**Jarvis**: chat column max 760px, user bubbles right (--bg-3), assistant plain text left with a streaming cursor,
a "Local model - no cloud" badge, and a small ambient ring that changes state (idle, thinking).
**Projects / Settings**: same cards, forms with labels above inputs, masked secrets, clear save feedback.

## Motion (150-250ms unless noted, ease: var(--ease))
Page change: fade + 8px rise. Cards on first load: stagger 40ms. Numbers: count up over 600ms.
Buttons: hover lift 1px, press scale .98. Skeleton shimmer while loading. Live dot pulse 2.4s.
Respect prefers-reduced-motion: disable all of the above except opacity changes.

## Fix list from the first screenshots
1. Status dots invisible (dark blobs). 2. GPU ring blank. 3. Cards of different sizes and half the page empty.
4. Project select empty. 5. Sidebar footer clipped at the bottom. 6. Form stretches the full 2500px width.
7. Unicode glyph icons. 8. Developer text in the UI.

## Acceptance checks (verify with Playwright DOM queries; the model cannot judge looks from images)
- Stylesheet loaded; body background is --bg-0; fonts resolve to IBM Plex.
- At 1440px and 2560px: main content width <= 1360px and horizontally centred; at 390px scrollWidth <= clientWidth.
- Cards in the same row have equal height. Every status dot has non-zero width and a non-transparent colour.
- The project select has at least one option when the backend lists projects.
- Sidebar footer fully inside the viewport. No element with a unicode glyph icon remains.
- Every text/background pair has contrast >= 4.5:1. Every button has a focus-visible style.
- Save screenshots (1440, 2560, 390) to docs/screens/ and mark them "NEEDS HUMAN VISUAL REVIEW".
  Never claim the design "looks good".

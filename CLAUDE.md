# Workspace rules

Work ONLY inside this folder. Never read or write outside it. `archive/` is read-only history; `knowledge/` holds digests.

## Layout
- `projects/<name>/` : one folder per project (created only by the script below)
- `resources/<domain>/` : shared references
- `.claude/skills/` : skills (read the matching one BEFORE starting work)
- `scripts/new_project.py` : creates projects

## Starting a project
When I say "start/new project" or ask to build something:
1. Pick a kebab-case name. Choose type: web | motion | robotics | general.
2. Run `python scripts/new_project.py "<name>" --type <type>`.
3. Work only in `projects/<name>/`. Copy needed resources into its `resources/`.
4. Keep that project's README.md and notes.md current (done / next).

## Skill routing
Roles, so skills don't overlap:
- `cinematic-web`: what to build (structure, motion, scroll storytelling). Start here for any site.
- `design-taste-frontend`: aesthetics, layout and visual decisions while designing.
- `impeccable`: final refinement and polish pass. Run it at the end of any visual work.
- `motion-graphics`: entry point for animation, video and audio. For Remotion specifics, read the matching `remotion-*` skill:
  remotion-create (new project), remotion-best-practices, remotion-studio (preview), remotion-multimedia (audio/video/images),
  remotion-captions, remotion-markup, remotion-interactivity, remotion-maps, remotion-saas, remotion-render (only when I ask to render),
  remotion-upgrade, remotion-docs (lookup).
- `robotics`: Arduino/ESP32/Pi/ROS.
Several apply -> read all of them, but only open the Remotion ones the task actually needs.k.

## Defaults
- Websites are cinematic by default: motion with purpose, smooth scroll, strong type, reduced-motion fallback.
- Content drives design. No generic templates.
- Plan first: 3-5 lines (goal, stack, scenes/sections) before writing code.
- Keep context small: read `references/` files only when needed; one task at a time.

## Definition of done (check before saying "done")
1. It runs with no console errors.
2. Visual check: take screenshots (Playwright) at desktop and mobile widths and look at them.
3. Motion: smooth, no layout jumps; `prefers-reduced-motion` handled.
4. Audio (if any): levels consistent, no clipping, synced to visuals.
5. README says how to run it. Dependencies are pinned.

## Safety and hygiene
- No secrets in code or docs. Use `.env`; never print or commit it.
- Ask before deleting files or running destructive commands.
- Preserve my manual edits; never overwrite them silently.
- Small, clearly named files. No clutter in the workspace root.
- Commit messages: imperative mood. Suggest a git checkpoint after each finished milestone.
- Robotics: always add limits, timeouts and an emergency stop to motor code.
- Never invent facts about libraries. If unsure of an API, check the docs or the installed package.

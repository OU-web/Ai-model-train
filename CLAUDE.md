# Workspace rules

This folder is my workspace. Work ONLY inside it. Never read or write outside this folder.

## Layout
- `projects/<project-name>/` : every project lives here, one folder each
- `resources/<domain>/`      : shared reference material per domain
- `.claude/skills/`          : skills (auto-selected from my prompt by their descriptions)
- `scripts/new_project.py`   : the only way to create a project

## When I say "start a project" (or "new project", "build me a ...")
1. Pick a short kebab-case name from my request.
2. Run: `python scripts/new_project.py "<name>" --type <web|motion|robotics|general>`
3. Do all work for that request inside `projects/<name>/`. Never put project files in the workspace root.
4. Copy any needed shared resources into `projects/<name>/resources/` instead of referencing outside paths.
5. Keep `projects/<name>/README.md` and `notes.md` updated with what exists and what is next.

## Skills
Before starting a task, check `.claude/skills/` and follow the matching skill. If several apply, use all of them.

## Hygiene
- Keep files small and named clearly; no stray files in the root.
- Never print or commit `.env` or API keys.
- Before big changes, state the plan in 3-5 lines.

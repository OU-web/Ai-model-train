# M7 pack: dashboard, settings, Claude Pro

Unzip into `D:\AI model\claude-workspace` (keep the folder paths). It adds:

| File | What it is |
|---|---|
| `projects/claude-gui/PLAN_M7.md` | M7a (backend) and M7b (frontend) checklists. Append to PLAN.md. |
| `projects/claude-gui/design-reference/dashboard.html`, `settings.html` | The approved look for the two new pages (open in a browser). |
| `projects/claude-gui/tools/setup-claude-pro.ps1` | Adds the `claude-pro` command (your Pro login). Plain `claude` stays on FreeLLMAPI. |
| `projects/claude-gui/tools/statusline_bridge.py` | Claude Code status line: shows 5-hour / weekly usage and feeds the dashboard. |
| `projects/claude-gui/backend/app/usage/claude_status.py` | Reads the bridge's files for the dashboard. |
| `projects/claude-gui/backend/tests/test_statusline_bridge.py`, `test_claude_status.py` | 34 tests for the two files above. |
| `scripts/run_milestone.ps1` | Same loop script, plus `-Account pro` to build with your Pro login. |

Order:
1. `python -m pytest projects/claude-gui/backend -q` (the new tests should pass straight away)
2. `powershell -ExecutionPolicy Bypass -File projects\claude-gui\tools\setup-claude-pro.ps1`
3. New terminal, `claude-pro`, log in with your Pro account, `/status` to check
4. `Get-Content projects\claude-gui\PLAN_M7.md | Add-Content projects\claude-gui\PLAN.md`
5. Build M7a, then M7b (in `claude-pro`, or with `run_milestone.ps1 -Milestone M7a -Account pro`)

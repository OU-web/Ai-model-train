# Usage:  powershell -ExecutionPolicy Bypass -File scripts\run_milestone.ps1 -Milestone M2 -MaxRounds 1
# Re-runs Claude Code non-interactively until every checkbox of the milestone in PLAN.md is ticked
# (or MaxRounds is reached), then runs the tests. Close any interactive `claude` session first.
param(
  [Parameter(Mandatory = $true)][string]$Milestone,
  [int]$MaxRounds = 6
)

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$plan = "projects\claude-gui\PLAN.md"
New-Item -ItemType Directory -Force -Path "logs" | Out-Null
$log = "logs\loop-$Milestone.log"
$errlog = "logs\stderr-$Milestone.log"

function Get-Unchecked {
  $inSection = $false
  $count = 0
  foreach ($line in Get-Content $plan) {
    if ($line -match '^## ') { $inSection = ($line -match "^## $Milestone\b") }
    elseif ($inSection -and $line -match '^\s*- \[ \]') { $count++ }
  }
  return $count
}

$prompt = @"
Read projects/claude-gui/PLAN.md and CLAUDE.md. Reply in English only.
Work on milestone $Milestone only. Do not announce next steps: use your tools directly.
Do the next unchecked items, run the tests, and tick only the boxes you have actually verified.
When the milestone's Done-when commands pass, commit with a clear message.

Tool rules (this run is unattended; anything not listed is denied and wastes a turn):
- Create and change files with the Write/Edit tools, never with shell commands.
- Run tests ONLY as: python -m pytest projects/claude-gui/backend -q  (no cd, no &&, no pipes).
- Do not use python -c, pip, find, cat, type or compound commands. Use Read, Glob and Grep instead.
- Never print or read .env files or environment variables.
- If a tool call is denied, do not retry it; use another approach or report the denial.
- Be efficient: write each file once, and stop exploring after at most 5 reads before writing code.
"@

# Only these tools run unattended; anything else is denied (dontAsk mode).
# File edits are NOT listed here on purpose: they come from .claude/settings.json (Edit(./projects/**)),
# so the unattended run can only edit inside projects/.
$tools = @(
  "Read", "Glob", "Grep", "Skill",
  "Bash(python -m pytest *)",
  "Bash(npm install *)", "Bash(npm run build *)",
  "Bash(git status *)", "Bash(git diff *)", "Bash(git log *)",
  "Bash(git add *)", "Bash(git commit *)",
  "Bash(dir *)", "Bash(ls *)"
)

for ($i = 1; $i -le $MaxRounds; $i++) {
  $left = Get-Unchecked
  if ($left -eq 0) { Write-Host "${Milestone}: all boxes ticked."; break }
  Write-Host "=== Round $i of $MaxRounds ($left unchecked) ==="

  # --output-format must come BEFORE --allowedTools (that flag swallows everything after it).
  $cliArgs = @("-p", $prompt, "--permission-mode", "dontAsk", "--max-turns", "60", "--output-format", "json")
  if ($i -gt 1) { $cliArgs += "--continue" }
  $cliArgs += "--allowedTools"
  $cliArgs += $tools

  $raw = & claude @cliArgs 2>> $errlog
  ($raw -join "`n") | Out-File -FilePath $log -Append -Encoding utf8

  try {
    $r = ($raw -join "`n") | ConvertFrom-Json
    Write-Host ("turns={0}  is_error={1}  subtype={2}" -f $r.num_turns, $r.is_error, $r.subtype)
    if ($r.permission_denials -and $r.permission_denials.Count -gt 0) {
      Write-Host "Permission denials (these waste turns):"
      $r.permission_denials | ForEach-Object { Write-Host ("  - " + ($_ | ConvertTo-Json -Compress -Depth 4)) }
    }
    Write-Host ("Result: " + $r.result)
  } catch {
    Write-Host "Could not parse JSON output; see $log and $errlog"
  }
}

Write-Host "=== Unchecked boxes left in ${Milestone}: $(Get-Unchecked) ==="
git status --short
Set-Location "projects\claude-gui\backend"
python -m pytest -q
Set-Location $root
git log --oneline -3

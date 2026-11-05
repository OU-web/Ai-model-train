# Usage (from anywhere):  powershell -File scripts\run_milestone.ps1 -Milestone M2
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
Never print or read .env files or environment variables.
If a command is denied, report which one instead of working around it.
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
  $cliArgs = @("-p", $prompt, "--permission-mode", "dontAsk", "--max-turns", "60")
  if ($i -gt 1) { $cliArgs += "--continue" }
  $cliArgs += "--allowedTools"
  $cliArgs += $tools
  & claude @cliArgs 2>&1 | Tee-Object -FilePath $log -Append
}

Write-Host "=== Unchecked boxes left in ${Milestone}: $(Get-Unchecked) ==="
Set-Location "projects\claude-gui\backend"
python -m pytest -q
Set-Location $root
git log --oneline -3

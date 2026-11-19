<#
setup-claude-pro.ps1 - adds a `claude-pro` command that uses your Claude Pro login.
Plain `claude` stays exactly as it is now (FreeLLMAPI).

  claude      -> FreeLLMAPI, unchanged    (profile folder %USERPROFILE%\.claude)
  claude-pro  -> your Claude Pro login    (profile folder %USERPROFILE%\.claude-pro)

Why: Claude Code uses ANTHROPIC_AUTH_TOKEN / ANTHROPIC_API_KEY before a Pro login, so while
FreeLLMAPI is configured, plain `claude` never uses Pro. claude-pro starts Claude Code with its own
profile folder and removes the gateway variables for that window only.

It also installs the dashboard status line in the Pro profile (tools\statusline_bridge.py).
It never reads or prints a secret, does not touch your FreeLLMAPI setup, and is safe to re-run.

Run from the workspace folder:
  powershell -ExecutionPolicy Bypass -File projects\claude-gui\tools\setup-claude-pro.ps1
#>
$ErrorActionPreference = 'Stop'

$toolsDir  = $PSScriptRoot
$guiDir    = Split-Path -Parent $toolsDir
$workspace = Split-Path -Parent (Split-Path -Parent $guiDir)
$bridge    = Join-Path $toolsDir 'statusline_bridge.py'
$proDir    = Join-Path $env:USERPROFILE '.claude-pro'
$proFile   = Join-Path $proDir 'settings.json'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Get-Prop($Object, [string]$Name) {
  if ($null -eq $Object) { return $null }
  $p = $Object.PSObject.Properties[$Name]
  if ($null -eq $p) { return $null }
  return $p.Value
}

function Get-GatewayNames($Settings) {
  $envBlock = Get-Prop $Settings 'env'
  if ($null -eq $envBlock) { return @() }
  return @($envBlock.PSObject.Properties | Where-Object { $_.Name -like 'ANTHROPIC_*' } | ForEach-Object { $_.Name })
}

Write-Host ''
Write-Host 'Setting up claude-pro (names only; secret values are never read or shown)' -ForegroundColor Cyan

# 1. Find the claude command; the launcher goes next to it so it is on PATH too.
$claude = Get-Command claude -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if ($null -eq $claude) {
  Write-Host 'Could not find `claude` on PATH. Open a new terminal (or reinstall Claude Code) and run this again.' -ForegroundColor Red
  exit 1
}
$launcherDir = Split-Path -Parent $claude.Source
Write-Host "  claude found in: $launcherDir"

# 2. Pro profile settings: add the dashboard status line (this file holds no secrets).
if (-not (Test-Path -LiteralPath $proDir)) { New-Item -ItemType Directory -Force -Path $proDir | Out-Null }
$settings = $null
if (Test-Path -LiteralPath $proFile) {
  $text = [System.IO.File]::ReadAllText($proFile)
  if (-not [string]::IsNullOrWhiteSpace($text)) {
    try { $settings = $text | ConvertFrom-Json }
    catch { Write-Host "Could not read $proFile as JSON. Fix or delete it, then run this again." -ForegroundColor Red; exit 1 }
  }
}
if ($null -eq $settings) { $settings = [pscustomobject]@{} }

$python = Get-Command python -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
$pyCmd = $null
if ($null -ne $python -and $python.Source -notlike '*WindowsApps*') { $pyCmd = 'python' }
elseif ($null -ne (Get-Command py -CommandType Application -ErrorAction SilentlyContinue)) { $pyCmd = 'py -3' }

$existing = Get-Prop $settings 'statusLine'
if ($null -eq $pyCmd) {
  Write-Host '  Python not found on PATH: status line skipped (the dashboard will show "no data" for Claude Pro).' -ForegroundColor Yellow
} elseif ($null -ne $existing -and -not ("$(Get-Prop $existing 'command')" -like '*statusline_bridge.py*')) {
  Write-Host "  You already have your own status line in $proFile. Left it alone." -ForegroundColor Yellow
  Write-Host '  To feed the dashboard, make it run: ' -NoNewline
  Write-Host ($pyCmd + ' "' + ($bridge -replace '\\', '/') + '" pro')
} else {
  # Forward slashes: Claude Code runs this through Git Bash when it is installed (see its status line docs).
  $command = $pyCmd + ' "' + ($bridge -replace '\\', '/') + '" pro'
  $settings | Add-Member -NotePropertyName 'statusLine' -NotePropertyValue ([pscustomobject]@{
    type    = 'command'
    command = $command
    padding = 0
  }) -Force
  [System.IO.File]::WriteAllText($proFile, ($settings | ConvertTo-Json -Depth 32), $utf8NoBom)
  Write-Host "  Status line installed in $proFile"
}

# 3. The claude-pro launcher (a .cmd works without changing the PowerShell execution policy).
$launcher = Join-Path $launcherDir 'claude-pro.cmd'
$launcherText = @'
@echo off
rem claude-pro: Claude Code with your Claude Pro login, in its own profile folder.
rem Gateway variables are removed for this window only; plain `claude` keeps using FreeLLMAPI.
setlocal
set "CLAUDE_CONFIG_DIR=%USERPROFILE%\.claude-pro"
for /f "delims==" %%V in ('set ANTHROPIC_ 2^>nul') do set "%%V="
set "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="
set "API_TIMEOUT_MS="
call claude %*
'@
$launcherText = ($launcherText -replace "`r?`n", "`r`n")
[System.IO.File]::WriteAllText($launcher, $launcherText, (New-Object System.Text.ASCIIEncoding))
Write-Host "  Launcher written: $launcher"

# 4. Warn about gateway settings that would still apply inside the workspace (names only).
$warned = $false
foreach ($name in @('settings.json', 'settings.local.json')) {
  $f = Join-Path $workspace (Join-Path '.claude' $name)
  if (-not (Test-Path -LiteralPath $f)) { continue }
  try { $s = [System.IO.File]::ReadAllText($f) | ConvertFrom-Json } catch { continue }
  $hits = @(Get-GatewayNames $s)
  if ($hits.Count -gt 0) {
    $warned = $true
    Write-Host ''
    Write-Host "WARNING: $f sets $($hits -join ', ')." -ForegroundColor Yellow
    Write-Host '  Project settings apply to every profile, so claude-pro would still use FreeLLMAPI in this folder.' -ForegroundColor Yellow
    Write-Host '  Move those env entries into %USERPROFILE%\.claude\settings.json (your FreeLLMAPI profile).' -ForegroundColor Yellow
    if ($name -eq 'settings.json') {
      Write-Host '  settings.json is committed to git: if a token was ever committed, create a new FreeLLMAPI key.' -ForegroundColor Yellow
    }
  }
}
$userVars = [Environment]::GetEnvironmentVariables('User')
$userHits = @($userVars.Keys | Where-Object { "$_" -like 'ANTHROPIC_*' })
if ($userHits.Count -gt 0) {
  Write-Host "  Note: user environment variables $($userHits -join ', ') stay as they are; claude-pro removes them for its own window."
}

Write-Host ''
Write-Host 'Done. Next:' -ForegroundColor Green
Write-Host '  1. Open a NEW terminal in your workspace folder.'
Write-Host '  2. Run  claude-pro   and log in with your Claude account (the one with Pro).'
Write-Host '  3. Type /status  -> it should show your Claude account, not a base URL.'
Write-Host '  4. Send one message: the status line at the bottom shows "5h ..%" and "week ..%".'
Write-Host '  5. Plain  claude  still uses FreeLLMAPI, exactly as before.'
if ($warned) { Write-Host '  First fix the WARNING above, or claude-pro will not use Pro inside the workspace.' -ForegroundColor Yellow }

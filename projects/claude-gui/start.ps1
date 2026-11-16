# claude-gui — one-command start
# Launches the backend (127.0.0.1:8000) and Vite dev server (localhost:5173).
# Usage:  ./start.ps1

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$BackendDir  = Join-Path $ProjectRoot "backend"
$FrontendDir = $ProjectRoot

# ── 1. Kill anything already on our ports ──────────────────────────
function Stop-PortListener($port) {
    # Match both IPv4 (127.0.0.1) and IPv6 (::1) localhost.
    $procs = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue |
             Where-Object { $_.LocalAddress -in @("127.0.0.1", "::1") } |
             Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($p in $procs) {
        if ($p -and $p -ne $PID) {
            Write-Host "Stopping process $p on port $port"
            Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
        }
    }
}
Stop-PortListener 8000
Stop-PortListener 5173

# ── 2. Start backend ──────────────────────────────────────────────
Write-Host "Starting backend on http://127.0.0.1:8000 ..."
$backend = Start-Process -FilePath "python" -ArgumentList "-m", "app.main" `
    -WorkingDirectory $BackendDir -PassThru -WindowStyle Hidden
Write-Host "  backend PID $($backend.Id)"

# ── 3. Start Vite ─────────────────────────────────────────────────
Write-Host "Starting Vite on http://localhost:5173 ..."
$vite = Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "npm", "run", "dev" `
    -WorkingDirectory $FrontendDir -PassThru -WindowStyle Hidden
Write-Host "  vite PID $($vite.Id)"

# ── 4. Wait for both to answer ────────────────────────────────────
Start-Sleep -Seconds 3
$backendOk = $false
$viteOk   = $false
for ($i = 0; $i -le 15; $i++) {
    if (-not $backendOk) {
        try { $null = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/v1/health" -TimeoutSec 2 -ErrorAction Stop; $backendOk = $true }
        catch { Start-Sleep -Seconds 1 }
    }
    if (-not $viteOk) {
        try { $null = Invoke-WebRequest -Uri "http://localhost:5173/" -TimeoutSec 2 -ErrorAction Stop; $viteOk = $true }
        catch { Start-Sleep -Seconds 1 }
    }
    if ($backendOk -and $viteOk) { break }
}

if ($backendOk) { Write-Host "  backend  OK" -ForegroundColor Green } else { Write-Host "  backend  FAILED" -ForegroundColor Red }
if ($viteOk)   { Write-Host "  vite     OK" -ForegroundColor Green } else { Write-Host "  vite     FAILED" -ForegroundColor Red }

Write-Host ""
Write-Host "GUI is ready at:  http://localhost:5173/"
Write-Host "Backend health:   http://127.0.0.1:8000/api/v1/health"
Write-Host "Stop with:        ./stop.ps1"
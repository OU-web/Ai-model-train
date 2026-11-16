# claude-gui — stop backend and Vite
# Usage:  ./stop.ps1

$ErrorActionPreference = "SilentlyContinue"

function Stop-PortListener($port) {
    # Match both IPv4 (127.0.0.1) and IPv6 (::1) localhost.
    $procs = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue |
             Where-Object { $_.LocalAddress -in @("127.0.0.1", "::1") } |
             Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($pid in $procs) {
        if ($pid -and $pid -ne $PID) {
            Write-Host "Stopping process $pid on port $port"
            Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
        }
    }
}

Stop-PortListener 8000
Stop-PortListener 5173
Write-Host "claude-gui stopped."
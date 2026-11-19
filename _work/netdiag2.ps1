# Network diagnostics part 2
Write-Host "=== Established TCP Connections ==="
Get-NetTCPConnection | Where-Object { $_.State -eq 'Established' } |
    Select-Object LocalAddress, LocalPort, RemoteAddress, RemotePort, OwningProcess |
    Sort-Object RemoteAddress | Format-Table -AutoSize

Write-Host "=== Radmin / VPN processes ==="
Get-Process | Where-Object { $_.ProcessName -match 'radmin|vpn' } |
    Select-Object ProcessName, Id, CPU | Format-Table -AutoSize

Write-Host "=== Active processes listening on 80/443 ==="
Get-NetTCPConnection | Where-Object { $_.LocalAddress -ne '127.0.0.1' -and $_.LocalPort -in 80,443,8080,8443 } |
    Select-Object LocalAddress, LocalPort, RemoteAddress, RemotePort, State, OwningProcess |
    Format-Table -AutoSize

Write-Host "=== DNS Client global ==="
Get-DnsClient | Format-List *

Write-Host "=== Winsock per-adapter ==="
netsh winsock show catalog 2>&1 | Select-String -Pattern "Provider Path|Protocol Chain|Entry Type" | Group-Object -Property { $_.Substring(0,40) } | ForEach-Object { $_.Name }

Write-Host "=== Netsh interface IPv4 show config (Ethernet) ==="
netsh interface ip show config "Ethernet"

Write-Host "=== Netsh interface IPv4 show config (Radmin VPN) ==="
netsh interface ip show config "Radmin VPN"

Write-Host "=== Netsh interface show interface ==="
netsh interface show interface

Write-Host "=== DNS client server address (all) ==="
Get-DnsClientServerAddress | Format-Table -AutoSize

Write-Host "=== WinHTTP proxy ==="
netsh winhttp show proxy

Write-Host "=== IE registry proxy ==="
Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" |
    Select-Object proxyEnable, proxyServer, AutoConfigURL | Format-List

Write-Host "=== Firewall profiles ==="
Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction | Format-Table -AutoSize

Write-Host "=== IPv4 routes ==="
Get-NetRoute -AddressFamily IPv4 | Format-Table -AutoSize

Write-Host "=== Adapter driver info ==="
Get-CimInstance Win32_NetworkAdapter | Where-Object { $_.NetEnabled } |
    Select-Object Name, Manufacturer, AdapterType, PhysicalAdapter, NetEnabled | Format-Table -AutoSize

Write-Host "=== Driver version (Ethernet) ==="
Get-CimInstance Win32_NetworkAdapter | Where-Object { $_.Description -eq 'Realtek Gaming 2.5GbE Family Controller' } |
    Select-Object Name, Manufacturer, DriverDate, DriverVersion | Format-List

Write-Host "=== DNS cache (non-answer / suspicious) ==="
Get-DnsClientCache | Where-Object { $_.Status -ne 'Success' } | Select-Object RecordName, RecordType, Status | Format-Table -AutoSize

Write-Host "=== Pathping to 8.8.8.8 ==="
pathping -n 4 8.8.8.8 2>&1 | Select-Object -Last 15

Write-Host "=== Tracert to 8.8.8.8 ==="
tracert -d -w 1000 8.8.8.8 2>&1 | Select-Object -First 20

Write-Host "=== Test-Connection to 8.8.8.8 (20 pings) ==="
Test-Connection -ComputerName 8.8.8.8 -Count 20 | Measure-Object ResponseTime -Average | Format-List Average

Write-Host "=== Test-Connection to 192.168.29.1 (20 pings) ==="
Test-Connection -ComputerName 192.168.29.1 -Count 20 | Measure-Object ResponseTime -Average | Format-List Average

Write-Host "=== HTTP test ==="
try { Invoke-WebRequest -Uri "http://www.baidu.com" -UseBasicParsing -TimeoutSec 8 -ErrorAction Stop | Select-Object StatusCode } catch { Write-Host "baidu failed: $_" }
try { Invoke-WebRequest -Uri "https://www.baidu.com" -UseBasicParsing -TimeoutSec 8 -ErrorAction Stop | Select-Object StatusCode } catch { Write-Host "baidu-ssl failed: $_" }
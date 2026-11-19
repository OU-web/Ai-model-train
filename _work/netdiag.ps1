# Network diagnostics - read only
Write-Host "=== IP Config (Ethernet) ==="
Get-NetIPConfiguration -InterfaceAlias Ethernet | Format-List *

Write-Host "=== IP Config (Radmin VPN) ==="
Get-NetIPConfiguration -InterfaceAlias "Radmin VPN" | Format-List *

Write-Host "=== DNS Cache (first 15) ==="
Get-DnsClientCache | Select-Object -First 15 | Format-Table -AutoSize

Write-Host "=== Proxy Settings ==="
netsh winhttp show proxy
Write-Host "=== IE Proxy (registry) ==="
Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" | Select-Object proxyEnable, proxyServer, AutoConfigURL | Format-List

Write-Host "=== Firewall profile state ==="
Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction | Format-Table -AutoSize

Write-Host "=== DNS Client settings ==="
Get-DnsClient | Format-Table -AutoSize

Write-Host "=== IPv4 Route table ==="
Get-NetRoute -AddressFamily IPv4 | Format-Table -AutoSize
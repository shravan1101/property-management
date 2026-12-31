# Lets other devices on your home Wi-Fi open the app: npm run firewall
# To undo it: npm run firewall -- -Remove
param([switch]$Remove, [switch]$Elevated)

$RuleName = 'Property Management (port 5000)'

$me = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $me.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host 'Windows will ask for permission, then a new window opens.'
  $arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Elevated"
  if ($Remove) { $arguments += ' -Remove' }
  try { Start-Process powershell.exe -Verb RunAs -ArgumentList $arguments -ErrorAction Stop } catch { Write-Host 'Permission was not given, so nothing changed.'; exit 1 }
  exit 0
}

function Confirm-Change($Question) { (Read-Host "$Question (y/N)").Trim().ToLower() -eq 'y' }

try {
  Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction Stop
  if ($Remove) {
    Write-Host 'Removed. Other devices can no longer use this rule to open the app.'
  } else {
    # Only this port, only on private networks, only from the same network.
    New-NetFirewallRule -DisplayName $RuleName -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5000 -Profile Private -RemoteAddress LocalSubnet -ErrorAction Stop | Out-Null
    Write-Host 'OK: devices on a private network can now open port 5000.'

    foreach ($network in Get-NetConnectionProfile | Where-Object { $_.NetworkCategory -eq 'Public' }) {
      Write-Host "`nWindows treats '$($network.Name)' as a public network, so the app is not reachable on it."
      Write-Host 'Answer y only if this is your own home or office Wi-Fi and you trust everyone on it.'
      if (Confirm-Change "Mark '$($network.Name)' as private?") {
        Set-NetConnectionProfile -InterfaceIndex $network.InterfaceIndex -NetworkCategory Private -ErrorAction Stop
        Write-Host 'OK: marked as private.'
      }
    }

    $broad = Get-NetFirewallApplicationFilter | Where-Object { $_.Program -like '*\node.exe' } | Get-NetFirewallRule |
      Where-Object { $_.Direction -eq 'Inbound' -and $_.Enabled -eq 'True' }
    $open = @($broad | Where-Object { $_.Action -eq 'Allow' })
    $blocked = @($broad | Where-Object { $_.Action -eq 'Block' })
    if ($open.Count) {
      Write-Host "`n$($open.Count) older rule(s) let every Node.js program on this PC accept connections ($(($open.Profile | Sort-Object -Unique) -join ', ') networks)."
      Write-Host 'This app does not need them. Another Node.js project you open from other devices might.'
      if (Confirm-Change 'Turn them off? (safer)') { $open | Disable-NetFirewallRule -ErrorAction Stop; Write-Host 'OK: turned off.' }
    }
    if ($blocked.Count) {
      Write-Host "`n$($blocked.Count) rule(s) block Node.js, which also blocks this app."
      if (Confirm-Change 'Turn them off?') { $blocked | Disable-NetFirewallRule -ErrorAction Stop; Write-Host 'OK: turned off.' }
    }
  }
} catch {
  Write-Host "`nSomething went wrong: $($_.Exception.Message)"
}
if ($Elevated) { Read-Host "`nPress Enter to close" | Out-Null }

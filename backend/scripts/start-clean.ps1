$ErrorActionPreference = "SilentlyContinue"

$envFile = Join-Path $PSScriptRoot "..\.env"
$port = 5001

if (Test-Path $envFile) {
  $portLine = Get-Content $envFile | Where-Object { $_ -match '^PORT=' } | Select-Object -First 1
  if ($portLine) {
    $parsed = ($portLine -split '=')[1]
    if ($parsed -match '^[0-9]+$') {
      $port = [int]$parsed
    }
  }
}

$conn = Get-NetTCPConnection -LocalPort $port -State Listen | Select-Object -First 1
if ($conn) {
  Write-Host "Stopping process $($conn.OwningProcess) on port $port..."
  Stop-Process -Id $conn.OwningProcess -Force
  Start-Sleep -Seconds 1
}

Write-Host "Starting backend on port $port..."
node src/server.js

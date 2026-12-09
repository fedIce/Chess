# Start Cloudflare tunnels for remote access to the chess application
# Requires: cloudflared (https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/)
#
# Usage: .\start-tunnels.ps1
# Or:    powershell -ExecutionPolicy Bypass -File start-tunnels.ps1

param(
    [int]$FrontendPort = 5173,
    [int]$WebSocketPort = 8080
)

$ErrorActionPreference = "Stop"

# Colors
function Write-Color($text, $color) {
    Write-Host $text -ForegroundColor $color
}

# Check if cloudflared is installed
$cloudflared = Get-Command cloudflared -ErrorAction SilentlyContinue
if (-not $cloudflared) {
    Write-Color "Error: cloudflared is not installed" Red
    Write-Host ""
    Write-Host "Install it from: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/"
    Write-Host ""
    Write-Host "Quick install:"
    Write-Host "  Windows (winget): winget install Cloudflare.cloudflared"
    Write-Host "  Windows (scoop):  scoop install cloudflared"
    exit 1
}

Write-Color "========================================" Blue
Write-Color "  Chess Application - Remote Access    " Blue
Write-Color "========================================" Blue
Write-Host ""

# Create temp files for capturing output
$frontendLog = [System.IO.Path]::GetTempFileName()
$websocketLog = [System.IO.Path]::GetTempFileName()

# Start tunnels as background jobs
Write-Color "Starting Frontend tunnel (port $FrontendPort)..." Yellow
$frontendJob = Start-Job -ScriptBlock {
    param($port, $logFile)
    cloudflared tunnel --url "http://localhost:$port" 2>&1 | Tee-Object -FilePath $logFile
} -ArgumentList $FrontendPort, $frontendLog

Write-Color "Starting WebSocket tunnel (port $WebSocketPort)..." Yellow
$websocketJob = Start-Job -ScriptBlock {
    param($port, $logFile)
    cloudflared tunnel --url "http://localhost:$port" 2>&1 | Tee-Object -FilePath $logFile
} -ArgumentList $WebSocketPort, $websocketLog

Write-Host ""
Write-Color "Waiting for tunnels to initialize..." Yellow

# Function to extract URL from log file
function Get-TunnelUrl($logFile, $timeout = 60) {
    $elapsed = 0
    while ($elapsed -lt $timeout) {
        if (Test-Path $logFile) {
            $content = Get-Content $logFile -Raw -ErrorAction SilentlyContinue
            if ($content) {
                $match = [regex]::Match($content, 'https://[a-zA-Z0-9-]+\.trycloudflare\.com')
                if ($match.Success) {
                    return $match.Value
                }
            }
        }
        Start-Sleep -Seconds 2
        $elapsed += 2
        Write-Host "." -NoNewline
    }
    return $null
}

# Wait and extract URLs
$frontendUrl = Get-TunnelUrl $frontendLog
$websocketUrl = Get-TunnelUrl $websocketLog

Write-Host ""
Write-Host ""
Write-Color "========================================" Green
Write-Color "  Tunnels Ready!                       " Green
Write-Color "========================================" Green
Write-Host ""

if ($frontendUrl) {
    Write-Host "Frontend URL:   " -NoNewline
    Write-Color $frontendUrl Green
} else {
    Write-Host "Frontend URL:   " -NoNewline
    Write-Color "Could not detect (check job output)" Red
}

if ($websocketUrl) {
    $websocketWssUrl = $websocketUrl -replace "https://", "wss://"
    Write-Host "WebSocket URL:  " -NoNewline
    Write-Color $websocketWssUrl Green

    # Update .env.local
    $envFile = Join-Path $PSScriptRoot "chess-frontend\.env.local"
    "VITE_WEBSOCKET_URL=$websocketWssUrl" | Out-File -FilePath $envFile -Encoding UTF8
    Write-Host ""
    Write-Color "Updated $envFile with WebSocket URL" Yellow
    Write-Color "Restart the frontend dev server for changes to take effect!" Yellow
} else {
    Write-Host "WebSocket URL:  " -NoNewline
    Write-Color "Could not detect (check job output)" Red
}

Write-Host ""
Write-Color "----------------------------------------" Blue
Write-Host "Make sure these services are running:"
Write-Host "  1. Frontend:  cd chess-frontend; npm run dev"
Write-Host "  2. Engine:    cd chess-engine-server; .\run.bat"
Write-Color "----------------------------------------" Blue
Write-Host ""

if ($frontendUrl) {
    Write-Host "Share this URL to play: " -NoNewline
    Write-Color $frontendUrl Cyan
    Write-Host ""
}

Write-Color "Press Ctrl+C to stop all tunnels" Yellow
Write-Host ""

# Keep script running and handle cleanup
try {
    # Show job output
    while ($true) {
        Receive-Job -Job $frontendJob -ErrorAction SilentlyContinue | Write-Host
        Receive-Job -Job $websocketJob -ErrorAction SilentlyContinue | Write-Host
        Start-Sleep -Seconds 1

        # Check if jobs are still running
        if ($frontendJob.State -eq "Failed" -or $websocketJob.State -eq "Failed") {
            Write-Color "A tunnel has failed. Check the output above for errors." Red
            break
        }
    }
} finally {
    Write-Host ""
    Write-Color "Shutting down tunnels..." Yellow
    Stop-Job -Job $frontendJob -ErrorAction SilentlyContinue
    Stop-Job -Job $websocketJob -ErrorAction SilentlyContinue
    Remove-Job -Job $frontendJob -Force -ErrorAction SilentlyContinue
    Remove-Job -Job $websocketJob -Force -ErrorAction SilentlyContinue
    Remove-Item $frontendLog -Force -ErrorAction SilentlyContinue
    Remove-Item $websocketLog -Force -ErrorAction SilentlyContinue
    Write-Color "Done." Green
}

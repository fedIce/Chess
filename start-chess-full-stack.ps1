# ============================================
# Chess Full Stack Startup Script (PowerShell)
# Starts both Backend and Frontend
# ============================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Chess Full Stack Startup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Configuration
$backendPath = "D:\chess-engine-server\build\bin\Release"
$backendExe = "$backendPath\chess_engine_server.exe"
$frontendPath = "D:\chess-frontend"

# Check if backend exists
if (-not (Test-Path $backendExe)) {
    Write-Host "ERROR: Backend server not found!" -ForegroundColor Red
    Write-Host "Expected path: $backendExe" -ForegroundColor Yellow
    Write-Host "Please build the chess engine server first." -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

# Check if frontend exists
if (-not (Test-Path "$frontendPath\package.json")) {
    Write-Host "ERROR: Frontend not found!" -ForegroundColor Red
    Write-Host "Expected path: $frontendPath" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

# Check if ports are already in use
Write-Host "Checking if ports are available..." -ForegroundColor Yellow

$port8080InUse = Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue
$port5173InUse = Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue

if ($port8080InUse) {
    Write-Host "WARNING: Port 8080 is already in use!" -ForegroundColor Yellow
    Write-Host "The backend server may already be running or another service is using this port." -ForegroundColor Yellow
    $continue = Read-Host "Continue anyway? (y/n)"
    if ($continue -ne 'y') {
        exit 0
    }
}

if ($port5173InUse) {
    Write-Host "WARNING: Port 5173 is already in use!" -ForegroundColor Yellow
    Write-Host "The frontend dev server may already be running or another service is using this port." -ForegroundColor Yellow
    $continue = Read-Host "Continue anyway? (y/n)"
    if ($continue -ne 'y') {
        exit 0
    }
}

Write-Host ""
Write-Host "Starting services..." -ForegroundColor Green
Write-Host ""

# Start backend server in a new window
Write-Host "[1/2] Starting Backend (WebSocket Server on port 8080)..." -ForegroundColor Cyan
Start-Process -FilePath "cmd.exe" -ArgumentList "/k", "cd /d `"$backendPath`" && echo Starting Chess Engine Server... && echo. && chess_engine_server.exe" -WindowStyle Normal

# Wait a moment for backend to start
Start-Sleep -Seconds 2

# Start frontend dev server in a new window
Write-Host "[2/2] Starting Frontend (Dev Server on port 5173)..." -ForegroundColor Cyan
Start-Process -FilePath "cmd.exe" -ArgumentList "/k", "cd /d `"$frontendPath`" && echo Starting Frontend Dev Server... && echo. && npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "   All Services Started!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Backend:  " -NoNewline
Write-Host "ws://localhost:8080" -ForegroundColor Yellow
Write-Host "Frontend: " -NoNewline
Write-Host "http://localhost:5173" -ForegroundColor Yellow
Write-Host ""
Write-Host "Two new windows have opened:" -ForegroundColor Cyan
Write-Host "  1. Chess Backend - WebSocket Server" -ForegroundColor White
Write-Host "  2. Chess Frontend - Dev Server" -ForegroundColor White
Write-Host ""
Write-Host "To stop services:" -ForegroundColor Cyan
Write-Host "  - Press Ctrl+C in each window, OR" -ForegroundColor White
Write-Host "  - Run stop-chess-services.bat" -ForegroundColor White
Write-Host ""
Write-Host "Opening browser in 3 seconds..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

# Open browser
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "Browser opened. You can close this window now." -ForegroundColor Green
Write-Host ""
Read-Host "Press Enter to exit"

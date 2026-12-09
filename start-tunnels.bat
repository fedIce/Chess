@echo off
REM Start Cloudflare tunnels for remote access to the chess application
REM Requires: cloudflared (https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/)

setlocal enabledelayedexpansion

REM Ports
set FRONTEND_PORT=5173
set WEBSOCKET_PORT=8080

REM Check if cloudflared is installed
where cloudflared >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: cloudflared is not installed
    echo.
    echo Install it from: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/
    echo.
    echo Quick install:
    echo   Windows ^(winget^): winget install Cloudflare.cloudflared
    echo   Windows ^(scoop^):  scoop install cloudflared
    exit /b 1
)

echo ========================================
echo   Chess Application - Remote Access
echo ========================================
echo.

REM Create temp directory for logs
set TEMP_DIR=%TEMP%\chess-tunnels
if not exist "%TEMP_DIR%" mkdir "%TEMP_DIR%"

echo Starting tunnels...
echo.
echo IMPORTANT: This script will start two tunnels in separate windows.
echo After both tunnels show their URLs, you need to:
echo.
echo 1. Copy the WebSocket tunnel URL (the SECOND window)
echo 2. Create/edit chess-frontend\.env.local with:
echo    VITE_WEBSOCKET_URL=wss://YOUR-WEBSOCKET-TUNNEL.trycloudflare.com
echo    (Replace https:// with wss://)
echo.
echo 3. Restart the frontend dev server
echo.
pause

REM Start frontend tunnel in new window
echo Starting Frontend tunnel on port %FRONTEND_PORT%...
start "Chess Frontend Tunnel" cmd /k "cloudflared tunnel --url http://localhost:%FRONTEND_PORT%"

REM Wait a moment before starting second tunnel
timeout /t 2 /nobreak >nul

REM Start WebSocket tunnel in new window
echo Starting WebSocket tunnel on port %WEBSOCKET_PORT%...
start "Chess WebSocket Tunnel" cmd /k "cloudflared tunnel --url http://localhost:%WEBSOCKET_PORT%"

echo.
echo ========================================
echo   Tunnels Starting...
echo ========================================
echo.
echo Two new windows should have opened with the tunnels.
echo.
echo Look for URLs like:
echo   https://something-random.trycloudflare.com
echo.
echo The FIRST window is your Frontend URL (share this to play)
echo The SECOND window is your WebSocket URL (use for .env.local)
echo.
echo ----------------------------------------
echo Make sure these services are running:
echo   1. Frontend:  cd chess-frontend ^&^& npm run dev
echo   2. Engine:    cd chess-engine-server ^&^& run.bat or run.sh
echo ----------------------------------------
echo.
echo Close this window when done. The tunnel windows will stay open.
echo.
pause

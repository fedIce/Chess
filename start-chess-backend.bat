@echo off
REM ============================================
REM Chess Engine Backend Startup Script
REM ============================================

echo.
echo ========================================
echo   Chess Engine Backend Startup
echo ========================================
echo.

REM Change to the server directory
cd /d "D:\chess-engine-server\build\bin\Release"

REM Check if server executable exists
if not exist "chess_engine_server.exe" (
    echo ERROR: chess_engine_server.exe not found!
    echo Please build the server first.
    echo.
    pause
    exit /b 1
)

REM Display configuration
echo Configuration:
echo   - WebSocket Server: Enabled (port 8080)
echo   - Logging Level: Debug
echo   - Log File: logs/chess_engine.log
echo.

REM Start the server
echo Starting Chess Engine WebSocket Server...
echo.
echo ----------------------------------------
echo Server Output:
echo ----------------------------------------
echo.

REM Run the server (this will block and show output)
chess_engine_server.exe

REM If server exits, show message
echo.
echo ----------------------------------------
echo Server stopped
echo ----------------------------------------
echo.
pause

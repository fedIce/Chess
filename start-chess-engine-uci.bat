@echo off
REM ============================================
REM Chess Engine - UCI Mode (for Arena, etc.)
REM ============================================

echo.
echo ========================================
echo   Chess Engine - UCI Mode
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

echo Configuration:
echo   - Mode: UCI (Universal Chess Interface)
echo   - For use with: Arena, ChessBase, Fritz, etc.
echo   - Config File: config/server_config_uci.toml
echo   - Log File: logs/chess_engine_uci.log
echo.
echo Starting Chess Engine in UCI mode...
echo.
echo NOTE: This will run in UCI mode.
echo       Use this executable path in Arena:
echo       D:\chess-engine-server\build\bin\Release\chess_engine_server.exe
echo.
echo ----------------------------------------
echo.

REM Run the server in UCI mode with the UCI config
chess_engine_server.exe config/server_config_uci.toml

REM If server exits, show message
echo.
echo ----------------------------------------
echo Engine stopped
echo ----------------------------------------
echo.
pause

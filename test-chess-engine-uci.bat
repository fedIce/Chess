@echo off
REM ============================================
REM Test Chess Engine UCI Mode
REM ============================================

echo.
echo ========================================
echo   Testing Chess Engine UCI Mode
echo ========================================
echo.

cd /d "D:\chess-engine-server\build\bin\Release"

echo Sending UCI commands to engine...
echo.
echo Commands being sent:
echo   1. uci
echo   2. isready
echo   3. quit
echo.
echo ----------------------------------------
echo Engine Response:
echo ----------------------------------------
echo.

REM Send UCI commands and show responses
(
echo uci
echo isready
echo quit
) | chess_engine_server.exe config/server_config_uci.toml

echo.
echo ----------------------------------------
echo.
echo If you saw "uciok" and "readyok", the engine works!
echo You can now configure it in Arena.
echo.
pause

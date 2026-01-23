@echo off
REM ============================================
REM Chess Engine Launcher Menu
REM ============================================

:menu
cls
echo.
echo ========================================
echo        Chess Engine Launcher
echo ========================================
echo.
echo Choose an option:
echo.
echo   1. Start Full Stack (Backend + Frontend)
echo   2. Start Backend Only (WebSocket)
echo   3. Test UCI Mode (for Arena)
echo   4. Stop All Services
echo   5. View Backend Logs
echo   6. Open Frontend in Browser
echo   7. Exit
echo.
echo ========================================
echo.

set /p choice="Enter your choice (1-7): "

if "%choice%"=="1" goto fullstack
if "%choice%"=="2" goto backend
if "%choice%"=="3" goto ucitest
if "%choice%"=="4" goto stop
if "%choice%"=="5" goto logs
if "%choice%"=="6" goto browser
if "%choice%"=="7" goto exit

echo Invalid choice. Please try again.
timeout /t 2 >nul
goto menu

:fullstack
echo.
echo Starting Full Stack...
call "D:\Chess\start-chess-full-stack.bat"
goto menu

:backend
echo.
echo Starting Backend Only...
call "D:\Chess\start-chess-backend.bat"
goto menu

:ucitest
echo.
echo Testing UCI Mode...
call "D:\Chess\test-chess-engine-uci.bat"
timeout /t 3 >nul
goto menu

:stop
echo.
echo Stopping All Services...
call "D:\Chess\stop-chess-services.bat"
timeout /t 3 >nul
goto menu

:logs
echo.
echo Opening Backend Logs...
if exist "D:\Chess\chess-engine-server\build\bin\Release\logs\chess_engine.log" (
    start notepad "D:\Chess\chess-engine-server\build\bin\Release\logs\chess_engine.log"
) else (
    echo Log file not found. Server may not have been started yet.
    timeout /t 3 >nul
)
goto menu

:browser
echo.
echo Opening Frontend in Browser...
start http://localhost:5173
timeout /t 2 >nul
goto menu

:exit
echo.
echo Goodbye!
timeout /t 1 >nul
exit

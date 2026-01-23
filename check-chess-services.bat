@echo off
REM ============================================
REM Chess Services Status Checker
REM ============================================

echo.
echo ========================================
echo   Chess Services Status Check
echo ========================================
echo.

echo Checking services...
echo.

REM Check Backend Server
echo [Backend Server - Port 8080]
tasklist /FI "IMAGENAME eq chess_engine_server.exe" 2>nul | find /I "chess_engine_server.exe" >nul
if %errorlevel% equ 0 (
    echo   Status: RUNNING
    echo   Process: chess_engine_server.exe
) else (
    echo   Status: STOPPED
)

echo.

REM Check if port 8080 is listening
netstat -ano | findstr ":8080 " >nul
if %errorlevel% equ 0 (
    echo   Port 8080: LISTENING
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8080 "') do (
        echo   PID: %%a
        goto :foundbackend
    )
    :foundbackend
) else (
    echo   Port 8080: NOT LISTENING
)

echo.
echo ----------------------------------------
echo.

REM Check Frontend Server
echo [Frontend Dev Server - Port 5173]
netstat -ano | findstr ":5173 " >nul
if %errorlevel% equ 0 (
    echo   Status: RUNNING
    echo   Port 5173: LISTENING
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 "') do (
        echo   PID: %%a
        goto :foundfrontend
    )
    :foundfrontend
) else (
    echo   Status: STOPPED
    echo   Port 5173: NOT LISTENING
)

echo.
echo ========================================
echo.

REM Check if both are running
tasklist /FI "IMAGENAME eq chess_engine_server.exe" 2>nul | find /I "chess_engine_server.exe" >nul
if %errorlevel% equ 0 (
    netstat -ano | findstr ":5173 " >nul
    if %errorlevel% equ 0 (
        echo All services are RUNNING
        echo Frontend: http://localhost:5173
        echo.
    ) else (
        echo Backend is running but Frontend is stopped
        echo Run: start-chess-full-stack.bat
        echo.
    )
) else (
    netstat -ano | findstr ":5173 " >nul
    if %errorlevel% equ 0 (
        echo Frontend is running but Backend is stopped
        echo Run: start-chess-backend.bat
        echo.
    ) else (
        echo All services are STOPPED
        echo Run: start-chess-full-stack.bat
        echo.
    )
)

pause

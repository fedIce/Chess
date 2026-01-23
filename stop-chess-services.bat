@echo off
REM ============================================
REM Chess Services Shutdown Script
REM ============================================

echo.
echo ========================================
echo   Chess Services Shutdown
echo ========================================
echo.

echo Stopping services...
echo.

REM Kill chess engine server processes
echo [1/4] Stopping Chess Engine Server...
taskkill /FI "IMAGENAME eq chess_engine_server.exe" /F 2>nul
if %errorlevel% equ 0 (
    echo    - Chess Engine Server stopped
) else (
    echo    - Chess Engine Server not running
)

REM Kill Chess Explanation Service process
exho [2/4] Stopping Chess Explanation Service...
taskkill /FI "WINDOWTITLE eq Chess Explanation Service" /F 2>nul
if %errorlevel% equ 0 (
    echo    - Chess Explanation Service stopped
) else (
    echo    - Chess Explanation Service not running
)

REM Kill Node.js dev server processes (Vite)
echo [3/4] Stopping Frontend Dev Server...
taskkill /FI "WINDOWTITLE eq Chess Frontend - Dev Server" /F 2>nul
if %errorlevel% equ 0 (
    echo    - Frontend Dev Server stopped
) else (
    echo    - Frontend Dev Server not running
)

REM Kill Chess AI Service process
echo [4/4] Stopping Chess AI Service...
taskkill /FI "WINDOWTITLE eq Chess AI Service" /F 2>nul
if %errorlevel% equ 0 (
    echo    - Chess AI Service stopped
) else (
    echo    - Chess AI Service not running
)

echo.
echo ========================================
echo   All Services Stopped
echo ========================================
echo.
pause

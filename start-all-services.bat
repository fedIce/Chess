@echo off
REM Chess Engine - Start All Services Script (Windows)
REM This script starts all required services for the chess engine system

setlocal enabledelayedexpansion

echo ===============================================
echo    Chess Engine - Starting All Services
echo ===============================================
echo.

REM Service directories
set "AUTH_SERVICE_DIR=D:\chess-auth-service"
set "CHESS_SERVER_DIR=D:\chess-engine-server"
set "FRONTEND_DIR=D:\chess-frontend"
set "EXPLANATION_SERVER_DIR=D:\chess-engine-server\external\explanation_service"

REM Check if directories exist
echo Checking directories...

if not exist "%AUTH_SERVICE_DIR%" (
    echo [ERROR] Auth service directory not found: %AUTH_SERVICE_DIR%
    pause
    exit /b 1
) else (
    echo [OK] Auth service directory found
)

if not exist "%CHESS_SERVER_DIR%" (
    echo [ERROR] Chess server directory not found: %CHESS_SERVER_DIR%
    pause
    exit /b 1
) else (
    echo [OK] Chess server directory found
)

REM
REM The bug happens because Windows batch IF ( ... ) ELSE ( ... ) must not be nested directly.
REM In the next block, the ELSE branch sets two variables.
REM To fix the bug, we must split logic such that each IF/ELSE block does not immediately contain another IF/ELSE block.
REM

REM Detect frontend directory correctly (don't nest if/else)
set "FRONTEND_EXISTS=0"
if exist "%FRONTEND_DIR%" (
    echo [OK] Frontend directory found
    set "FRONTEND_EXISTS=1"
) else (
    echo [WARNING] Frontend directory not found (optional): %FRONTEND_DIR%
)
echo.

REM Check if services are already running
echo Checking if services are already running...

netstat -an | findstr ":3001 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo [WARNING] Port 3001 already in use (Auth service may be running)
    set "AUTH_RUNNING=1"
) else (
    set "AUTH_RUNNING=0"
)

netstat -an | findstr ":8083 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo [WARNING] Port 8083 already in use (Explanation Service may be running)
    set "EXPLANATION_RUNNING=1"
) else (
    set "EXPLANATION_RUNNING=0"
)

netstat -an | findstr ":8080 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo [WARNING] Port 8080 already in use (Chess server may be running)
    set "SERVER_RUNNING=1"
) else (
    set "SERVER_RUNNING=0"
)

netstat -an | findstr ":5173 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo [WARNING] Port 5173 already in use (Frontend may be running)
    set "FRONTEND_RUNNING=1"
) else (
    set "FRONTEND_RUNNING=0"
)
echo.

REM Start auth service
if "%AUTH_RUNNING%"=="0" (
    echo 1. Starting Auth Service (Node.js)...

    if not exist "%AUTH_SERVICE_DIR%\node_modules" (
        echo    Installing dependencies...
        cd /d "%AUTH_SERVICE_DIR%"
        call npm install
    )

    echo    Starting auth service on port 3001...
    start "Chess Auth Service" cmd /k "cd /d %AUTH_SERVICE_DIR% && npm run dev"

    echo    [OK] Auth service starting in new window
    timeout /t 3 /nobreak >nul
) else (
    echo 1. Auth Service already running (skipping)
)
echo.

REM Start Explanation service
if "%EXPLANATION_RUNNING%"=="0" (
    echo 2. Starting Explanation Service...
    cd /d "%EXPLANATION_SERVER_DIR%"
    call start_service.bat
    echo    [OK] Chess Explanation Service starting
) else (
    echo 2. Explanation Service already running (skipping)
)
echo.

REM Build and start chess server
if "%SERVER_RUNNING%"=="0" (
    echo 3. Building Chess Server (C++)...
    cd /d "%CHESS_SERVER_DIR%"

    if not exist "%CHESS_SERVER_DIR%\build" (
        echo    No build directory found, creating...
    )

    call rebuild.bat
    echo.

    echo    Starting chess server on port 8080...
    start "Chess Engine Server" cmd /k "cd /d %CHESS_SERVER_DIR% && run.bat"

    echo    [OK] Chess server starting in new window
    timeout /t 2 /nobreak >nul
) else (
    echo 3. Chess Server already running (skipping)
)
echo.

REM Start frontend (optional)
if "%FRONTEND_EXISTS%"=="1" (
    if "%FRONTEND_RUNNING%"=="0" (
        echo 4. Starting Frontend (React)...
        cd /d "%FRONTEND_DIR%"

        if not exist "%FRONTEND_DIR%\node_modules" (
            echo    Installing dependencies...
            call npm install
        )

        echo    Starting frontend on port 5173...
        start "Chess Frontend" cmd /k "cd /d %FRONTEND_DIR% && npm run dev"

        echo    [OK] Frontend starting in new window
    ) else (
        echo 4. Frontend already running (skipping)
    )
) else (
    echo 4. Frontend directory not found (skipping)
)
echo.

REM Summary
echo ===============================================
echo    All Services Started!
echo ===============================================
echo.
echo Service Status:
if "%AUTH_RUNNING%"=="0" (
    echo   [OK] Auth Service:    http://localhost:3001
) else (
    echo   [SKIP] Auth Service already running: http://localhost:3001
)
if "%SERVER_RUNNING%"=="0" (
    echo   [OK] Chess Server:    ws://localhost:8080
) else (
    echo   [SKIP] Chess Server already running: ws://localhost:8080
)
if "%EXPLANATION_RUNNING%"=="0" (
    echo   [OK] Explanation Service: http://localhost:8083
) else (
    echo   [SKIP] Explanation Service already running: http://localhost:8083
)
if "%FRONTEND_EXISTS%"=="1" (
    if "%FRONTEND_RUNNING%"=="0" (
        echo   [OK] Frontend:        http://localhost:5173
    ) else (
        echo   [SKIP] Frontend already running: http://localhost:5173
    )
)
echo.
echo Quick Links:
echo   Frontend UI:       http://localhost:5173
echo   Auth API Health:   http://localhost:3001/health
echo   Leaderboard:       http://localhost:3001/api/auth/leaderboard
echo.
echo Press Ctrl+C in each terminal window to stop services
echo.

pause
exit /b 0

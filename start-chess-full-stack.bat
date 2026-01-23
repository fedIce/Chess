@echo off
setlocal EnableExtensions
title Chess Full Stack Startup

echo.
echo ========================================
echo   Chess Full Stack Startup
echo ========================================
echo.

REM ======================================================
REM Validate required files
REM ======================================================

if not exist "D:\Chess\chess-engine-server\build\bin\Release\chess_engine_server.exe" (
    echo [ERROR] Backend server not found
    echo Build the chess engine server first
    echo.
    pause
    exit /b 1
)

if not exist "D:\Chess\chess-frontend\package.json" (
    echo [ERROR] Frontend not found at D:\Chess\chess-frontend
    echo.
    pause
    exit /b 1
)

if not exist "D:\Chess\chess-engine-server\external\ai_service\chessbot_service.py" (
    echo [ERROR] AI service chessbot_service.py not found
    echo.
    pause
    exit /b 1
)

if not exist "D:\Chess\chess-engine-server\external\explanation_service\app.py" (
    echo [ERROR] Explanation service app.py not found
    echo.
    pause
    exit /b 1
)

REM ======================================================
REM Initialize startup flags
REM ======================================================

set START_BACKEND=1
set START_AI=1
set START_EXPL=1
set START_FRONT=1

REM ======================================================
REM Check ports safely
REM ======================================================

call :check_port 8080 START_BACKEND Backend
call :check_port 8082 START_AI AI_Service
call :check_port 8083 START_EXPL Explanation_Service
call :check_port 5173 START_FRONT Frontend

echo.
echo Starting services...
echo.

REM ======================================================
REM Backend
REM ======================================================

if "%START_BACKEND%"=="1" (
    echo [1/4] Starting Backend on port 8080
    start "Chess Backend" cmd /k ^
         "cd /d D:\Chess\chess-engine-server\build\bin\Release\ && echo Starting Chess Engine Server && echo. && chess_engine_server.exe"
) else (
    echo [1/4] Backend already running
)

REM ======================================================
REM AI Service
REM ======================================================

if "%START_AI%"=="1" (
    echo [2/4] Starting AI Service on port 8082
    start "Chess AI Service" cmd /k "cd /d D:\Chess\chess-engine-server\external\ai_service\ && echo Starting ChessBot AI Service && echo. && python chessbot_service.py"
) else (
    echo [2/4] AI Service already running
)

REM ======================================================
REM Explanation Service
REM ======================================================

if "%START_EXPL%"=="1" (
    echo [3/4] Starting Explanation Service on port 8083
    start "Chess Explanation Service" cmd /k "cd /d D:\Chess\chess-engine-server\external\explanation_service\ && echo Starting Explanation Service && echo. && python app.py"

) else (
    echo [3/4] Explanation Service already running
)

timeout /t 2 /nobreak >nul

REM ======================================================
REM Frontend
REM ======================================================

if "%START_FRONT%"=="1" (
    echo [4/4] Starting Frontend on port 5173
    start "Chess Frontend" cmd /k "cd /d D:\Chess\chess-frontend\ && echo Starting Frontend Dev Server && echo. && npm run dev"
) else (
    echo [4/4] Frontend already running
)

REM ======================================================
REM Summary
REM ======================================================

echo.
echo ========================================
echo   Startup Summary
echo ========================================
echo.

call :summary Backend            %START_BACKEND% http://localhost:8080
call :summary AI_Service         %START_AI%      http://localhost:8082
call :summary Explanation_API    %START_EXPL%    http://localhost:8083
call :summary Frontend           %START_FRONT%   http://localhost:5173

echo.
echo Press Ctrl+C in each service window to stop services
echo.
pause
exit /b 0

REM ======================================================
REM Functions
REM ======================================================

:check_port
REM %1 port, %2 flag var, %3 label
netstat -an | findstr ":%~1 " | findstr LISTENING >nul 2>&1
if errorlevel 1 (
    set %~2=1
) else (
    echo [!] %~3 already listening on port %~1
    set %~2=0
)
exit /b

:summary
REM %1 name, %2 flag, %3 url
if "%~2"=="1" (
    echo [STARTED] %~1 - %~3
) else (
    echo [RUNNING] %~1 - %~3
)
exit /b


@REM  start "Chess Explanation Service" cmd /k cd /d "D:\chess-engine-server\external\explanation_service" && echo Starting Explanation Service && echo. && python app.py
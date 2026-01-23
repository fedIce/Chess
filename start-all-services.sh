#!/bin/bash

# Chess Engine - Start All Services Script
# This script starts all required services for the chess engine system

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}╔═══════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║   Chess Engine - Starting All Services       ║${NC}"
echo -e "${CYAN}╚═══════════════════════════════════════════════╝${NC}"
echo ""

# Check if running on Windows (Git Bash)
IS_WINDOWS=false
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "win32" ]]; then
    IS_WINDOWS=true
fi

# Service directories
AUTH_SERVICE_DIR="D:/chess-auth-service"
CHESS_SERVER_DIR="D:/chess-engine-server"
FRONTEND_DIR="D:/chess-frontend"

# Check if directories exist
echo -e "${BLUE}Checking directories...${NC}"

if [ ! -d "$AUTH_SERVICE_DIR" ]; then
    echo -e "${RED}✗ Auth service directory not found: $AUTH_SERVICE_DIR${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Auth service directory found${NC}"

if [ ! -d "$CHESS_SERVER_DIR" ]; then
    echo -e "${RED}✗ Chess server directory not found: $CHESS_SERVER_DIR${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Chess server directory found${NC}"

if [ ! -d "$FRONTEND_DIR" ]; then
    echo -e "${YELLOW}⚠ Frontend directory not found (optional): $FRONTEND_DIR${NC}"
    FRONTEND_EXISTS=false
else
    echo -e "${GREEN}✓ Frontend directory found${NC}"
    FRONTEND_EXISTS=true
fi
echo ""

# Function to check if port is in use
check_port() {
    local port=$1
    if command -v netstat &> /dev/null; then
        netstat -an | grep ":$port " | grep LISTEN > /dev/null 2>&1
    elif command -v ss &> /dev/null; then
        ss -ln | grep ":$port " > /dev/null 2>&1
    else
        return 1
    fi
}

# Check if services are already running
echo -e "${BLUE}Checking if services are already running...${NC}"

if check_port 3001; then
    echo -e "${YELLOW}⚠ Port 3001 already in use (Auth service may be running)${NC}"
    AUTH_RUNNING=true
else
    AUTH_RUNNING=false
fi

if check_port 8080; then
    echo -e "${YELLOW}⚠ Port 8080 already in use (Chess server may be running)${NC}"
    SERVER_RUNNING=true
else
    SERVER_RUNNING=false
fi

if check_port 5173; then
    echo -e "${YELLOW}⚠ Port 5173 already in use (Frontend may be running)${NC}"
    FRONTEND_RUNNING=true
else
    FRONTEND_RUNNING=false
fi
echo ""

# Start auth service
if [ "$AUTH_RUNNING" = false ]; then
    echo -e "${BLUE}1. Starting Auth Service (Node.js)...${NC}"
    cd "$AUTH_SERVICE_DIR"

    if [ ! -d "node_modules" ]; then
        echo -e "${YELLOW}   Installing dependencies...${NC}"
        npm install
    fi

    echo -e "${GREEN}   Starting auth service on port 3001...${NC}"
    if [ "$IS_WINDOWS" = true ]; then
        start "Chess Auth Service" cmd /c "cd /d $AUTH_SERVICE_DIR && npm run dev"
    else
        gnome-terminal --title="Chess Auth Service" -- bash -c "cd $AUTH_SERVICE_DIR && npm run dev; exec bash" &
    fi

    echo -e "${GREEN}   ✓ Auth service starting in new window${NC}"
    sleep 3
else
    echo -e "${YELLOW}1. Auth Service already running (skipping)${NC}"
fi
echo ""

# Build and start chess server
if [ "$SERVER_RUNNING" = false ]; then
    echo -e "${BLUE}2. Building Chess Server (C++)...${NC}"
    cd "$CHESS_SERVER_DIR"

    if [ ! -d "build" ]; then
        echo -e "${YELLOW}   No build directory found, creating...${NC}"
    fi

    ./rebuild.sh
    echo ""

    echo -e "${GREEN}   Starting chess server on port 8080...${NC}"
    if [ "$IS_WINDOWS" = true ]; then
        start "Chess Engine Server" cmd /c "cd /d $CHESS_SERVER_DIR && ./run.sh"
    else
        gnome-terminal --title="Chess Engine Server" -- bash -c "cd $CHESS_SERVER_DIR && ./run.sh; exec bash" &
    fi

    echo -e "${GREEN}   ✓ Chess server starting in new window${NC}"
    sleep 2
else
    echo -e "${YELLOW}2. Chess Server already running (skipping)${NC}"
fi
echo ""

# Start frontend (optional)
if [ "$FRONTEND_EXISTS" = true ] && [ "$FRONTEND_RUNNING" = false ]; then
    echo -e "${BLUE}3. Starting Frontend (React)...${NC}"
    cd "$FRONTEND_DIR"

    if [ ! -d "node_modules" ]; then
        echo -e "${YELLOW}   Installing dependencies...${NC}"
        npm install
    fi

    echo -e "${GREEN}   Starting frontend on port 5173...${NC}"
    if [ "$IS_WINDOWS" = true ]; then
        start "Chess Frontend" cmd /c "cd /d $FRONTEND_DIR && npm run dev"
    else
        gnome-terminal --title="Chess Frontend" -- bash -c "cd $FRONTEND_DIR && npm run dev; exec bash" &
    fi

    echo -e "${GREEN}   ✓ Frontend starting in new window${NC}"
elif [ "$FRONTEND_EXISTS" = true ]; then
    echo -e "${YELLOW}3. Frontend already running (skipping)${NC}"
fi
echo ""

# Summary
echo -e "${GREEN}╔═══════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   All Services Started! ✓                     ║${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}Service Status:${NC}"
echo -e "  ${GREEN}✓ Auth Service:    http://localhost:3001${NC}"
echo -e "  ${GREEN}✓ Chess Server:    ws://localhost:8080${NC}"
if [ "$FRONTEND_EXISTS" = true ]; then
    echo -e "  ${GREEN}✓ Frontend:        http://localhost:5173${NC}"
fi
echo ""
echo -e "${BLUE}Quick Links:${NC}"
echo -e "  ${CYAN}Frontend UI:       http://localhost:5173${NC}"
echo -e "  ${CYAN}Auth API Health:   http://localhost:3001/health${NC}"
echo -e "  ${CYAN}Leaderboard:       http://localhost:3001/api/auth/leaderboard${NC}"
echo ""
echo -e "${YELLOW}Press Ctrl+C in each terminal window to stop services${NC}"
echo ""

exit 0

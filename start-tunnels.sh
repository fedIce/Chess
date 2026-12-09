#!/bin/bash
# Start Cloudflare tunnels for remote access to the chess application
# Requires: cloudflared (https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/)

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Ports
FRONTEND_PORT=${FRONTEND_PORT:-5173}
WEBSOCKET_PORT=${WEBSOCKET_PORT:-8080}

# Temp files for tunnel URLs
FRONTEND_URL_FILE=$(mktemp)
WEBSOCKET_URL_FILE=$(mktemp)

# Cleanup function
cleanup() {
    echo -e "\n${YELLOW}Shutting down tunnels...${NC}"
    jobs -p | xargs -r kill 2>/dev/null || true
    rm -f "$FRONTEND_URL_FILE" "$WEBSOCKET_URL_FILE"
    exit 0
}

trap cleanup SIGINT SIGTERM

# Check if cloudflared is installed
if ! command -v cloudflared &> /dev/null; then
    echo -e "${RED}Error: cloudflared is not installed${NC}"
    echo "Install it from: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/"
    echo ""
    echo "Quick install:"
    echo "  Windows (winget): winget install Cloudflare.cloudflared"
    echo "  Windows (scoop):  scoop install cloudflared"
    echo "  macOS:            brew install cloudflared"
    echo "  Linux:            See https://pkg.cloudflare.com/"
    exit 1
fi

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Chess Application - Remote Access    ${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Function to extract URL from cloudflared output
extract_url() {
    local log_file=$1
    local url_file=$2
    local timeout=30
    local elapsed=0

    while [ $elapsed -lt $timeout ]; do
        if [ -f "$log_file" ]; then
            # Look for the tunnel URL in the log
            local url=$(grep -oE 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$log_file" 2>/dev/null | head -1)
            if [ -n "$url" ]; then
                echo "$url" > "$url_file"
                return 0
            fi
        fi
        sleep 1
        elapsed=$((elapsed + 1))
    done
    return 1
}

# Start frontend tunnel
echo -e "${YELLOW}Starting frontend tunnel (port $FRONTEND_PORT)...${NC}"
FRONTEND_LOG=$(mktemp)
cloudflared tunnel --url "http://localhost:$FRONTEND_PORT" 2>&1 | tee "$FRONTEND_LOG" &
FRONTEND_PID=$!

# Start WebSocket tunnel
echo -e "${YELLOW}Starting WebSocket tunnel (port $WEBSOCKET_PORT)...${NC}"
WEBSOCKET_LOG=$(mktemp)
cloudflared tunnel --url "http://localhost:$WEBSOCKET_PORT" 2>&1 | tee "$WEBSOCKET_LOG" &
WEBSOCKET_PID=$!

echo ""
echo -e "${YELLOW}Waiting for tunnels to initialize...${NC}"
sleep 5

# Extract URLs
FRONTEND_URL=""
WEBSOCKET_URL=""

# Try to extract frontend URL
for i in {1..30}; do
    FRONTEND_URL=$(grep -oE 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$FRONTEND_LOG" 2>/dev/null | head -1)
    if [ -n "$FRONTEND_URL" ]; then
        break
    fi
    sleep 1
done

# Try to extract WebSocket URL (from the second tunnel)
for i in {1..30}; do
    WEBSOCKET_URL=$(grep -oE 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$WEBSOCKET_LOG" 2>/dev/null | head -1)
    if [ -n "$WEBSOCKET_URL" ]; then
        break
    fi
    sleep 1
done

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Tunnels Ready!                       ${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

if [ -n "$FRONTEND_URL" ]; then
    echo -e "${GREEN}Frontend URL:${NC}   $FRONTEND_URL"
else
    echo -e "${RED}Frontend URL:${NC}   Could not detect (check logs)"
fi

if [ -n "$WEBSOCKET_URL" ]; then
    # Convert https to wss for WebSocket
    WEBSOCKET_WSS_URL=$(echo "$WEBSOCKET_URL" | sed 's/https:/wss:/')
    echo -e "${GREEN}WebSocket URL:${NC}  $WEBSOCKET_WSS_URL"

    # Update .env.local
    ENV_FILE="chess-frontend/.env.local"
    echo "VITE_WEBSOCKET_URL=$WEBSOCKET_WSS_URL" > "$ENV_FILE"
    echo ""
    echo -e "${YELLOW}Updated $ENV_FILE with WebSocket URL${NC}"
    echo -e "${YELLOW}Restart the frontend dev server for changes to take effect${NC}"
else
    echo -e "${RED}WebSocket URL:${NC} Could not detect (check logs)"
fi

echo ""
echo -e "${BLUE}----------------------------------------${NC}"
echo -e "${BLUE}Make sure these services are running:${NC}"
echo -e "  1. Frontend:  cd chess-frontend && npm run dev"
echo -e "  2. Engine:    cd chess-engine-server && ./run.sh"
echo -e "${BLUE}----------------------------------------${NC}"
echo ""
echo -e "${YELLOW}Press Ctrl+C to stop all tunnels${NC}"
echo ""

# Keep script running and show tunnel output
wait

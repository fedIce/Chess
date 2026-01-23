# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A full-stack chess application with three main components:
- **chess-engine-server**: C++17 chess engine with WebSocket multiplayer, UCI protocol support, and LLM-powered move explanations
- **chess-frontend**: React 19 + TypeScript frontend with Vite, Tailwind CSS, and Zustand state management
- **chess-auth-service**: Node.js/Express authentication service with SQLite and JWT

## Build Commands

### Chess Engine Server (C++)
```bash
cd chess-engine-server
./rebuild.sh           # Incremental build
./rebuild.sh clean     # Clean build from scratch
./run.sh              # Run server (auto-builds if needed)
```

Manual CMake build:
```bash
cd chess-engine-server
mkdir build && cd build
cmake .. -DCMAKE_TOOLCHAIN_FILE=C:/vcpkg/scripts/buildsystems/vcpkg.cmake -G "Visual Studio 17 2022" -A x64
cmake --build . --config Release
```

### Frontend (React)
```bash
cd chess-frontend
npm install
npm run dev           # Development server (port 5173)
npm run build         # Production build (tsc + vite)
npm run lint          # ESLint
```

### Auth Service (Node.js)
```bash
cd chess-auth-service
npm install
npm run migrate       # Initialize SQLite database
npm run dev           # Development server (port 3001)
```

### Start All Services
```bash
./start-all-services.sh   # Starts auth (3001), engine (8080), frontend (5173)
```

## Architecture

### Chess Engine Server Structure
```
chess-engine-server/src/
  core/
    chess/ChessEngine.h     # Board wrapper around disservin/chess-library
    game/GameSession.h      # Game state, players, teams, clock
    game/GameManager.h      # Multi-game orchestration
    game/GameClock.h        # Time control system
    game/Team.h             # Team mode with pass-the-baton
  interface/
    websocket/              # Boost.Beast WebSocket server
      MessageProtocol.h     # JSON message types (create_game, make_move, etc.)
      WebSocketServer.h     # Connection handling
  ai/
    evaluation/ContributionTracker.h  # Player performance metrics
    explanation/ExplanationClient.h   # LLM service integration
  services/
    AuthServiceClient.h     # HTTP client for auth service
  types/
    ChessTypes.h            # Move, Color, GameResult
    GameTypes.h             # GameConfig, GameState
```

### Frontend Structure
```
chess-frontend/src/
  stores/                   # Zustand stores (authStore, gameStore, connectionStore)
  services/websocket.ts     # WebSocket client to engine server
  hooks/useChess.ts         # Chess.js integration
  components/
    game/                   # ChessBoard, MoveHistory, GameControls
    team/                   # TeamRoster, TurnIndicator, TeamTimer
    analytics/              # ContributionDashboard, MoveQualityChart
    explanations/           # MoveExplanation (LLM-powered)
```

### WebSocket Message Protocol
Messages are JSON with `type` and `data` fields. Key types:
- Client to server: `create_game`, `join_game`, `make_move`, `resign`, `offer_draw`
- Server to client: `game_created`, `move_made`, `game_over`, `error`

## Key Dependencies

### C++ (vcpkg)
- boost-beast, boost-asio (WebSocket/networking)
- nlohmann-json (JSON parsing)
- spdlog (logging)
- cpp-httplib (HTTP client for auth service)
- toml11 (configuration)
- gtest (testing, currently disabled)
- external/chess-library (disservin/chess-library for move generation)

### Frontend
- react-chessboard (board UI)
- chess.js (client-side validation)
- zustand (state management)
- react-router-dom (routing)
- recharts (analytics charts)

## Configuration

### Server Config (chess-engine-server/config/server_config.toml)
- `websocket_port = 8080`
- `uci_enabled = true` for chess GUI compatibility

### LLM Config (chess-engine-server/config/llm_config.toml)
- Supports mock, OpenAI GPT-4, Anthropic Claude, Leon-LLM backends
- API keys read from environment variables

## Testing

Unit tests exist in `chess-engine-server/tests/unit/` but are currently disabled in CMakeLists.txt. To enable:
1. Uncomment test targets in CMakeLists.txt
2. Run: `cmake --build . --target run_tests`

Test files:
- test_chess_engine.cpp
- test_game_session.cpp
- test_game_manager.cpp
- test_websocket.cpp

## Service Ports
- Auth Service: 3001
- Chess Engine WebSocket: 8080
- Frontend: 5173
- LLM Explanation Service: 8082/8083 (optional)

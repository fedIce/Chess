# Chess Engine - Build & Run Guide

Quick reference for building and running all chess engine services.

---

## Quick Start (All Services)

### Option 1: Start Everything at Once

```bash
cd D:/
./start-all-services.sh
```

This will start:
- ✅ Auth Service (port 3001)
- ✅ Chess Server (port 8080)
- ✅ Frontend (port 5173)

Each service runs in its own terminal window.

---

## Individual Services

### 1. Auth Service (Node.js)

**Directory**: `D:/chess-auth-service`

**First Time Setup**:
```bash
cd D:/chess-auth-service
npm install
npm run migrate  # Create database
```

**Start Service**:
```bash
npm run dev
```

**Runs on**: `http://localhost:3001`

**Health Check**:
```bash
curl http://localhost:3001/health
```

---

### 2. Chess Server (C++)

**Directory**: `D:/chess-engine-server`

#### Build Scripts

**Standard Build** (incremental):
```bash
cd D:/chess-engine-server
./rebuild.sh
```

**Clean Build** (from scratch):
```bash
cd D:/chess-engine-server
./rebuild.sh clean
```

**What it does**:
- Creates `build/` directory
- Runs CMake configuration
- Compiles all C++ source files
- Links with Boost, JSON, spdlog libraries
- Creates executable at `build/bin/chess_engine_server`

#### Run Server

**Using run script** (recommended):
```bash
cd D:/chess-engine-server
./run.sh
```

**Manual run**:
```bash
cd D:/chess-engine-server/build/bin
./chess_engine_server
```

**Runs on**: WebSocket server at `ws://localhost:8080`

---

### 3. Frontend (React + Vite)

**Directory**: `D:/chess-frontend`

**First Time Setup**:
```bash
cd D:/chess-frontend
npm install
```

**Start Development Server**:
```bash
npm run dev
```

**Runs on**: `http://localhost:5173`

**Production Build**:
```bash
npm run build
npm run preview  # Preview production build
```

---

## Build Script Details

### rebuild.sh

**Location**: `D:/chess-engine-server/rebuild.sh`

**Usage**:
```bash
./rebuild.sh         # Normal build
./rebuild.sh clean   # Clean build (removes build dir)
```

**Features**:
- ✅ Colored output
- ✅ Error detection
- ✅ Checks for auth service
- ✅ Shows executable location
- ✅ Parallel build with `-j` flag
- ✅ Release configuration

**Output**:
```
╔═══════════════════════════════════════════════╗
║   Chess Engine Server - Build Script         ║
╚═══════════════════════════════════════════════╝

📁 Creating build directory...
   ✓ Build directory created

⚙️  Configuring CMake...
   [CMake output...]
   ✓ CMake configuration successful

🔨 Building project...
   [Build output...]
   ✓ Build successful

╔═══════════════════════════════════════════════╗
║   Build Complete! ✓                          ║
╚═══════════════════════════════════════════════╝
```

---

### run.sh

**Location**: `D:/chess-engine-server/run.sh`

**Usage**:
```bash
./run.sh
```

**Features**:
- ✅ Auto-builds if executable missing
- ✅ Checks auth service status
- ✅ Prompts if auth service not running
- ✅ Navigates to correct directory
- ✅ Handles .exe extension on Windows

---

### start-all-services.sh

**Location**: `D:/start-all-services.sh`

**Usage**:
```bash
cd D:/
./start-all-services.sh
```

**Features**:
- ✅ Starts all 3 services
- ✅ Checks if already running
- ✅ Opens new terminal windows
- ✅ Builds chess server if needed
- ✅ Installs npm dependencies if needed
- ✅ Works on Windows (Git Bash) and Linux
- ✅ Shows service URLs

**Output**:
```
╔═══════════════════════════════════════════════╗
║   All Services Started! ✓                     ║
╚═══════════════════════════════════════════════╝

Service Status:
  ✓ Auth Service:    http://localhost:3001
  ✓ Chess Server:    ws://localhost:8080
  ✓ Frontend:        http://localhost:5173

Quick Links:
  Frontend UI:       http://localhost:5173
  Auth API Health:   http://localhost:3001/health
  Leaderboard:       http://localhost:3001/api/auth/leaderboard
```

---

## Common Issues

### Issue: "CMake not found"

**Solution**:
```bash
# Windows (with vcpkg)
vcpkg install cmake

# Or download from: https://cmake.org/download/
```

### Issue: "Boost not found"

**Solution**:
```bash
# Install via vcpkg
vcpkg install boost-system boost-asio
```

### Issue: "Permission denied" on scripts

**Solution**:
```bash
chmod +x rebuild.sh run.sh
```

### Issue: Port already in use

**Check what's using the port**:
```bash
# Windows
netstat -ano | findstr :3001
netstat -ano | findstr :8080

# Linux
lsof -i :3001
lsof -i :8080
```

**Kill process**:
```bash
# Windows (replace PID)
taskkill /PID <pid> /F

# Linux
kill -9 <pid>
```

### Issue: Auth service offline during game

**Effect**: Games work, but ELO doesn't update

**Solution**: Start auth service, ELO will update for future games

---

## Development Workflow

### Typical Development Session

1. **Start all services**:
   ```bash
   cd D:/
   ./start-all-services.sh
   ```

2. **Make changes to C++ code**:
   ```bash
   # Edit files in D:/chess-engine-server/src/
   ```

3. **Rebuild and restart**:
   ```bash
   cd D:/chess-engine-server
   ./rebuild.sh
   # Ctrl+C in chess server terminal
   ./run.sh
   ```

4. **Test in browser**: Visit `http://localhost:5173`

### Quick Rebuild Loop

```bash
# Terminal 1 - Keep auth service running
cd D:/chess-auth-service && npm run dev

# Terminal 2 - Edit, rebuild, test
cd D:/chess-engine-server
# ... edit code ...
./rebuild.sh && ./run.sh
```

---

## Testing ELO Updates

1. **Ensure auth service is running**:
   ```bash
   curl http://localhost:3001/health
   # Should return: {"status":"healthy",...}
   ```

2. **Create two user accounts** via frontend

3. **Play a complete game** (resign, checkmate, or draw)

4. **Check logs**:
   - Auth service should show: `"POST /api/games/complete"`
   - Chess server should show: `"Notifying auth service of game completion"`

5. **Verify database**:
   ```bash
   cd D:/chess-auth-service/database
   sqlite3 chess_auth.db
   SELECT username, elo_rating, wins, losses FROM users;
   ```

---

## Build Configurations

### Debug Build

```bash
cd D:/chess-engine-server/build
cmake .. -DCMAKE_BUILD_TYPE=Debug
cmake --build .
```

### Release Build (default)

```bash
./rebuild.sh
# Automatically uses Release configuration
```

### Verbose Build

```bash
cd D:/chess-engine-server/build
cmake --build . --verbose
```

---

## Directory Structure

```
D:/
├── chess-auth-service/         # Node.js auth service
│   ├── src/
│   ├── database/
│   │   └── chess_auth.db       # SQLite database
│   ├── package.json
│   └── .env                     # Configuration
│
├── chess-engine-server/        # C++ chess server
│   ├── src/
│   │   ├── core/
│   │   ├── services/           # AuthServiceClient
│   │   └── interface/
│   ├── build/                   # Build output
│   │   └── bin/
│   │       └── chess_engine_server  # Executable
│   ├── rebuild.sh              # Build script
│   └── run.sh                  # Run script
│
├── chess-frontend/             # React frontend
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
│
└── start-all-services.sh       # Master start script
```

---

## Scripts Summary

| Script | Location | Purpose |
|--------|----------|---------|
| `rebuild.sh` | `D:/chess-engine-server/` | Build C++ server |
| `run.sh` | `D:/chess-engine-server/` | Run C++ server |
| `start-all-services.sh` | `D:/` | Start all services |

---

## Quick Reference

### Build
```bash
cd D:/chess-engine-server && ./rebuild.sh
```

### Run All
```bash
cd D:/ && ./start-all-services.sh
```

### Stop Services
- Press `Ctrl+C` in each terminal window

### Check Status
```bash
curl http://localhost:3001/health    # Auth service
curl http://localhost:5173          # Frontend (returns HTML)
# Chess server: Check for WebSocket on port 8080
```

---

## Next Steps After Build

1. ✅ Build successful → Run server
2. ✅ Server running → Open frontend
3. ✅ Create user accounts
4. ✅ Play games
5. ✅ Watch ELO updates in database

Enjoy your chess engine! ♟️

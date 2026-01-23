# Chess Engine - One-Click Startup Guide

## 🚀 Quick Start Scripts

Three startup scripts have been created in `D:\` for easy access:

### 1. **Backend Only** (Recommended for development)
```
D:\start-chess-backend.bat
```
- Starts only the WebSocket chess engine server
- Runs on port 8080
- Shows server logs in the console

### 2. **Full Stack** (Recommended for playing)
```
D:\start-chess-full-stack.bat
```
- Starts both backend and frontend
- Opens two separate windows:
  - Backend: WebSocket server (port 8080)
  - Frontend: Dev server (port 5173)
- Automatically opens your browser after 3 seconds

### 3. **Full Stack (PowerShell)** (Advanced)
```
D:\start-chess-full-stack.ps1
```
- Same as Full Stack but with PowerShell
- Better error handling
- Colored output
- Port availability checking
- **Note:** Right-click → "Run with PowerShell"

## 🛑 Stopping Services

### Option 1: Stop All Services
```
D:\stop-chess-services.bat
```
Double-click to stop all running chess services.

### Option 2: Manual Stop
Press `Ctrl+C` in each service window to stop them individually.

---

## 📋 Usage Instructions

### For Regular Use:
1. **Double-click** `start-chess-full-stack.bat`
2. Wait for two windows to open
3. Browser will automatically open to http://localhost:5173
4. Start playing chess!

### For Development:
1. **Backend Only:** Double-click `start-chess-backend.bat`
2. **Frontend Separately:** Open terminal in `D:\chess-frontend` and run `npm run dev`

---

## 🔧 Services Overview

| Service | Port | Description |
|---------|------|-------------|
| **WebSocket Server** | 8080 | Chess engine backend (C++) |
| **Frontend Dev Server** | 5173 | React frontend (Vite) |

---

## ⚠️ Troubleshooting

### "Port already in use" error:
1. Run `stop-chess-services.bat` to kill existing services
2. Or manually check with: `netstat -ano | findstr "8080"`
3. Kill the process: `taskkill /PID <process_id> /F`

### Backend server not found:
1. Build the server first: `cd D:\chess-engine-server\build`
2. Run: `MSBuild chess_engine_server.vcxproj /p:Configuration=Release`

### Frontend dependencies missing:
1. Navigate to: `cd D:\chess-frontend`
2. Run: `npm install`

---

## 📁 File Locations

- **Backend Server:** `D:\chess-engine-server\build\bin\Release\chess_engine_server.exe`
- **Backend Config:** `D:\chess-engine-server\build\bin\Release\config\server_config.toml`
- **Backend Logs:** `D:\chess-engine-server\build\bin\Release\logs\chess_engine.log`
- **Frontend:** `D:\chess-frontend\`

---

## 🎮 First Time Setup

1. Make sure both services are built:
   - Backend: C++ server compiled
   - Frontend: `npm install` completed

2. Run `start-chess-full-stack.bat`

3. Navigate to http://localhost:5173

4. Click "Lobby" → "Create Game" → Start playing!

---

## 💡 Tips

- Keep the service windows open to see real-time logs
- Use `Ctrl+F5` in browser to hard refresh if UI doesn't update
- Check backend logs at `D:\chess-engine-server\build\bin\Release\logs\chess_engine.log`
- Frontend console (F12) shows WebSocket connection status

---

## 🔗 Quick Links

- **Frontend:** http://localhost:5173
- **WebSocket:** ws://localhost:8080
- **Backend Logs:** `D:\chess-engine-server\build\bin\Release\logs\chess_engine.log`

---

**Enjoy your chess game! ♟️**

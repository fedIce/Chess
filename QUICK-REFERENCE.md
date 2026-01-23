# Chess Engine - Quick Reference Card

## 🎮 What Do You Want to Do?

### **Play Chess in Web Browser**
```
✅ Double-click: chess-launcher.bat
   → Choose option 1
   → Browser opens automatically
```
**Or directly:**
```
✅ Double-click: start-chess-full-stack.bat
```

---

### **Use with Arena Chess GUI**
```
✅ Step 1: Double-click: test-chess-engine-uci.bat
   (Verify you see "uciok" and "readyok")

✅ Step 2: In Arena:
   - Engines → Install New Engine
   - Select: D:\chess-engine-server\build\bin\Release\chess_engine_server.exe
   - Type: UCI
   - Command line: config/server_config_uci.toml

✅ Step 3: Read: ARENA-SETUP-GUIDE.md for details
```

---

### **Develop Backend**
```
✅ Double-click: start-chess-backend.bat
   (Starts WebSocket server only)
```

---

### **Stop Everything**
```
✅ Double-click: stop-chess-services.bat
```

---

### **Check Status**
```
✅ Double-click: check-chess-services.bat
```

---

## 📁 Important Paths

| What | Path |
|------|------|
| **Engine Executable** | `D:\chess-engine-server\build\bin\Release\chess_engine_server.exe` |
| **WebSocket Config** | `D:\chess-engine-server\build\bin\Release\config\server_config.toml` |
| **UCI Config** | `D:\chess-engine-server\build\bin\Release\config\server_config_uci.toml` |
| **WebSocket Logs** | `D:\chess-engine-server\build\bin\Release\logs\chess_engine.log` |
| **UCI Logs** | `D:\chess-engine-server\build\bin\Release\logs\chess_engine_uci.log` |
| **Frontend** | `D:\chess-frontend\` |

---

## 🌐 URLs

| Service | URL |
|---------|-----|
| **Web Frontend** | http://localhost:5173 |
| **WebSocket** | ws://localhost:8080 |

---

## 🚨 Troubleshooting

| Problem | Solution |
|---------|----------|
| Port already in use | Run `stop-chess-services.bat` |
| Arena doesn't work | Run `test-chess-engine-uci.bat` |
| Frontend won't load | Check `check-chess-services.bat` |
| Can't connect | Make sure backend is running |

---

## 📚 Full Documentation

| Document | Purpose |
|----------|---------|
| `STARTUP-GUIDE.md` | Complete startup documentation |
| `ARENA-SETUP-GUIDE.md` | Arena Chess GUI setup |
| `QUICK-REFERENCE.md` | This file |

---

## ⚙️ Two Operating Modes

The chess engine has **TWO MODES** that **cannot run simultaneously**:

### 1. WebSocket Mode (for Web Frontend)
- **Config:** `server_config.toml`
- **Startup:** `start-chess-full-stack.bat` or `start-chess-backend.bat`
- **Port:** 8080
- **Use with:** Web browser

### 2. UCI Mode (for Chess GUIs)
- **Config:** `server_config_uci.toml`
- **Startup:** Arena starts it automatically
- **Port:** None (stdin/stdout communication)
- **Use with:** Arena, ChessBase, Fritz, etc.

**⚠️ IMPORTANT:** Stop WebSocket mode before using Arena!

---

## 🎯 Common Tasks

### I want to play online with a friend:
1. `start-chess-full-stack.bat`
2. Both players open http://localhost:5173
3. Create game → Share game ID

### I want to test the engine's strength:
1. `stop-chess-services.bat` (stop WebSocket if running)
2. Open Arena
3. Install engine with UCI config
4. Play against it

### I'm developing features:
1. `start-chess-backend.bat` (backend only)
2. Open separate terminal in `D:\chess-frontend`
3. Run `npm run dev`
4. Edit code and test

---

**Keep this file handy for quick reference! 📌**

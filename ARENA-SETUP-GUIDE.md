# Arena Chess GUI - Setup Guide

## 🎯 How to Use Chess Engine with Arena

Arena is a chess GUI that communicates with engines using the UCI (Universal Chess Interface) protocol.

---

## ⚡ Quick Setup

### Step 1: Test UCI Mode Works

1. **Run the UCI test script:**
   ```
   Double-click: D:\test-chess-engine-uci.bat
   ```

2. **Verify you see:**
   ```
   id name ChessBot Team Engine
   id author Chess Engine Team
   uciok
   readyok
   ```

3. If you see these messages, UCI mode is working! ✅

---

### Step 2: Configure Arena

1. **Open Arena Chess GUI**

2. **Install the engine:**
   - Click: `Engines` → `Install New Engine...`
   - Navigate to: `D:\chess-engine-server\build\bin\Release\`
   - Select: `chess_engine_server.exe`
   - Click: `Open`

3. **When prompted, select engine type:**
   - Choose: `UCI`
   - Click: `OK`

4. **Configure the engine (IMPORTANT):**
   - In the "Details" section
   - **Command Line Parameters:** Add this parameter:
     ```
     config/server_config_uci.toml
     ```
   - This tells the engine to use UCI mode instead of WebSocket mode

5. **Click `OK` to finish**

---

### Step 3: Use the Engine

1. **Activate the engine:**
   - Click: `Engines` → Select `ChessBot Team Engine`

2. **Start analyzing or playing:**
   - For analysis: The engine will start automatically
   - For playing: `Game` → `New Game`
   - Select `ChessBot Team Engine` as one of the players

---

## 🔧 Troubleshooting

### Engine doesn't appear in Arena

**Problem:** Arena can't find or load the engine.

**Solution:**
1. Make sure the path is correct:
   ```
   D:\chess-engine-server\build\bin\Release\chess_engine_server.exe
   ```
2. Run the test script to verify UCI mode works
3. Check that `server_config_uci.toml` exists in the `config` folder

---

### Engine loads but doesn't respond

**Problem:** Engine is in WebSocket mode instead of UCI mode.

**Solution:**
1. Delete the engine from Arena
2. Re-install with command line parameter:
   ```
   config/server_config_uci.toml
   ```
3. Make sure you select "UCI" (not "Winboard") when installing

---

### Arena says "Engine terminated"

**Problem:** The engine crashed or exited unexpectedly.

**Solution:**
1. Check the log file:
   ```
   D:\chess-engine-server\build\bin\Release\logs\chess_engine_uci.log
   ```
2. Look for error messages
3. Make sure the engine was built correctly
4. Try the test script to verify basic UCI functionality

---

### Engine is using WebSocket mode

**Problem:** You see "WebSocket server running" in logs.

**Solution:**
You need to specify the UCI config file:
1. In Arena: `Engines` → `Manage...`
2. Select your engine
3. Click `Details`
4. Add to **Command Line:** `config/server_config_uci.toml`
5. Click `OK`

---

## 📝 Important Notes

### Two Modes - Two Configs

The chess engine can run in **two different modes**:

| Mode | Config File | Used For | Startup Script |
|------|-------------|----------|----------------|
| **WebSocket** | `server_config.toml` | Web frontend | `start-chess-backend.bat` |
| **UCI** | `server_config_uci.toml` | Arena, ChessBase, etc. | Let Arena start it |

**DO NOT run both at the same time!**

### Command Line Parameter is Critical

When installing in Arena, you **MUST** add this command line parameter:
```
config/server_config_uci.toml
```

Without it, the engine will try to use WebSocket mode and won't work with Arena.

---

## 🎮 Alternative: Use Engine Directly

If you want to interact with UCI mode manually:

1. **Open Command Prompt**
2. **Navigate to:**
   ```
   cd D:\chess-engine-server\build\bin\Release
   ```
3. **Run:**
   ```
   chess_engine_server.exe config/server_config_uci.toml
   ```
4. **Type UCI commands:**
   ```
   uci
   isready
   position startpos
   go depth 10
   quit
   ```

---

## 📊 Verify Installation

After setting up in Arena:

1. **Start a new game** with the engine
2. **Check the log file:**
   ```
   D:\chess-engine-server\build\bin\Release\logs\chess_engine_uci.log
   ```
3. You should see UCI commands being received and processed

---

## 🔗 Files Created

All UCI-related files are in `D:\`:

- ✅ `start-chess-engine-uci.bat` - Start engine in UCI mode (standalone)
- ✅ `test-chess-engine-uci.bat` - Test UCI functionality
- ✅ `ARENA-SETUP-GUIDE.md` - This guide
- ✅ `server_config_uci.toml` - UCI mode configuration

---

## 💡 Pro Tips

1. **Don't run WebSocket and UCI modes simultaneously** - they'll conflict
2. **Stop WebSocket server before using Arena:**
   ```
   D:\stop-chess-services.bat
   ```
3. **Check logs if something doesn't work** - logs reveal what went wrong
4. **Use the test script** to verify UCI mode before configuring Arena

---

## 🆘 Still Having Issues?

1. Run `D:\test-chess-engine-uci.bat` and share the output
2. Check `logs/chess_engine_uci.log` for error messages
3. Make sure you're using the correct config file path in Arena

---

**Happy playing! ♟️**

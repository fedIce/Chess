
## Lobby
<img width="800" height="410" alt="ezgif-393a50f79e9e01e9" src="https://github.com/user-attachments/assets/0f9852de-083e-47f2-9673-9394adba1145" />


## In Game
<img width="800" height="410" alt="ezgif-3487e1e581e5525e" src="https://github.com/user-attachments/assets/84588a3b-7945-4992-8457-97c2679964ba" />






# Chess Arena

A real-time chess app for 1v1 and team games, with bot opponents, clocks, spectator mode, accounts, and move explanations.

You play in the browser. A C++ server runs the games over WebSocket. A small Node service handles accounts, friends, and ratings.

## What you can do

- Play **1v1** or **team** games (pass-the-baton: one player moves at a time for their side)
- Play against **ChessBot**, **Maia**, **Stockfish**, or a random mover
- Set **time controls**, resign, and offer draws
- **Watch** live games
- Sign in, track **ELO**, add friends, and invite them
- Get **move explanations** and post-game contribution stats (when the explanation service is running)

## How the pieces fit

```text
Browser (React)  --WebSocket-->  Chess engine (C++)  --HTTP-->  Auth (Node + SQLite)
       |                              |                              |
       |                              +--> ChessBot   :8082
       |                              +--> Maia       :8085
       |                              +--> Stockfish  (local UCI)
       +--HTTP (login, friends)------> Auth          :3001
```

| Service | Port | Role |
| --- | --- | --- |
| Frontend | 5173 | Board, lobby, accounts |
| Chess engine | 8080 | Games, clocks, bots |
| Auth | 3001 | Register, login, friends, ELO |
| ChessBot | 8082 | Neural opponent |
| Explanation | 8083 | Move write-ups |
| Maia | 8085 | Human-like opponent |

The engine must be started from `chess-engine-server/build/bin/Release` so it can see `config/server_config.toml`. With that file, WebSocket mode is on and UCI mode is off.

## Requirements

- **Node.js** 18+
- **Python** 3.8+ (ChessBot, Maia, explanations)
- **CMake**, **Visual Studio 2022** (Desktop C++), and **vcpkg** if you need to rebuild the engine
- A prebuilt `chess_engine_server.exe` is enough if you only want to run it

## Quick start (Windows)

From the repo root, with the engine already built:

```bat
start-chess-full-stack.bat
```

That starts the engine, ChessBot, the explanation service, and the frontend.

Auth is separate:

```bat
cd chess-auth-service
npm install
npm run migrate
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

On first run, copy the engine config next to the binary if it is missing:

```bat
xcopy /E /I chess-engine-server\config chess-engine-server\build\bin\Release\config
```

`start-chess-full-stack.bat` does not start auth. Login, friends, and ELO need the auth service on port 3001.

## Run each part yourself

### Frontend

```bash
cd chess-frontend
npm install
npm run dev
```

Local play uses `ws://localhost:8080` automatically. To point at another engine, set `chess-frontend/.env.local`:

```env
VITE_WEBSOCKET_URL=ws://localhost:8080
VITE_API_URL=http://localhost:3001
```

Restart Vite after changing that file.

### Auth

```bash
cd chess-auth-service
npm install
npm run migrate
npm run dev
```

Copy `.env` and change `JWT_SECRET` before you share a deployment. `ALLOWED_ORIGINS` must include the site the browser is actually using.

Health check: [http://localhost:3001/health](http://localhost:3001/health)

### Engine

```bat
cd chess-engine-server\build\bin\Release
chess_engine_server.exe
```

You should see `WebSocket server running on ws://localhost:8080`.

Rebuild (Windows):

```bat
cd chess-engine-server
rebuild.bat
```

Or with CMake:

```bash
cd chess-engine-server
cmake -S . -B build -DCMAKE_TOOLCHAIN_FILE=C:/vcpkg/scripts/buildsystems/vcpkg.cmake -G "Visual Studio 17 2022" -A x64
cmake --build build --config Release
```

### Bots and explanations

```bat
cd chess-engine-server\external\ai_service
python chessbot_service.py

cd chess-engine-server\external\maia-service
python maia_service.py --port 8085 --device cpu

cd chess-engine-server\external\explanation_service
python app.py
```

ChessBot takes a little while to load its model. The lobby asks the engine once which bots are online, so refresh the page after a bot finishes starting. A bot shows offline when its process is down, or when the browser is talking to a different engine than the one you started.

Stockfish is a local executable. Its path is in `chess-engine-server/config/ai_models.toml`.

## Project layout

```text
chess-frontend/          React 19, Vite, Tailwind, Zustand, chess.js
chess-engine-server/     C++17 game server (Boost.Beast, nlohmann/json)
  config/                Ports, logging, which bots are enabled
  external/ai_service/   ChessBot
  external/maia-service/ Maia
  external/explanation_service/
chess-auth-service/      Express, SQLite, JWT
```

Useful scripts at the repo root:

| Script | What it does |
| --- | --- |
| `start-chess-full-stack.bat` | Engine, ChessBot, explanations, frontend |
| `start-chess-backend.bat` | Engine only (expects an older path; prefer the full-stack script) |
| `stop-chess-services.bat` | Stop chess processes |
| `chess-launcher.bat` | Small menu for start / stop |

## Playing

1. Open the lobby.
2. Create a game: human opponent, or an AI engine and a difficulty.
3. For teams, set how many humans and bots sit on each side.
4. Share the game, or join one from the list.
5. Watch a game with **Watch** if you are not playing.

Guest play works without an account. Sign in if you want a saved rating, friends, and invites.

## Remote access

The frontend can be served through a Cloudflare Tunnel. Set `VITE_WEBSOCKET_URL` and `VITE_API_URL` in `.env.local` to the public `wss://` and `https://` hosts, add those origins to the auth service `ALLOWED_ORIGINS`, and restart Vite and auth.

Use hostnames that are a single label under your zone (for example `chess.example.com`, `chess-ws.example.com`, `chess-api.example.com`). Nested names like `ws.chess.example.com` often fail TLS on a free Cloudflare certificate.

## Configuration

- Engine: `chess-engine-server/config/server_config.toml`  
  `websocket_enabled`, `websocket_port`, AI and explanation URLs.
- Bots: `chess-engine-server/config/ai_models.toml`  
  Turn a bot off with `is_active = false`.
- Auth: `chess-auth-service/.env`  
  Port, JWT secret, allowed browser origins.
- Frontend: `chess-frontend/.env.local`  
  Engine and auth URLs. This file should stay out of git if it has deployment-specific hosts.

## Tests

Engine unit tests live in `chess-engine-server/tests/unit/` and are commented out in CMake. Enable the test targets, then:

```bash
cmake --build build --target run_tests
```

Frontend:

```bash
cd chess-frontend
npm run lint
npx tsc --noEmit
```

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Board never connects | Engine is running on 8080, and `VITE_WEBSOCKET_URL` matches it. Restart Vite after editing `.env.local`. |
| Engine exits immediately | `config/` is next to `chess_engine_server.exe`. Without it the process starts in UCI mode and stops. |
| Bots say Offline | ChessBot/Maia/Stockfish are up, then refresh the lobby. The page does not poll bot status. |
| Login fails from another machine | Auth is running, and the site origin is listed in `ALLOWED_ORIGINS`. |
| Port already in use | `netstat -ano \| findstr ":8080"` and stop the old process, or run `stop-chess-services.bat`. |

## License

Add a license file before you publish the repository if you want others to reuse the code.

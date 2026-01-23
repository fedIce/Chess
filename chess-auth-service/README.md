# Chess Authentication Service

A Node.js/Express authentication and user management service for the Chess Engine Server.

## Features

- User registration and login
- JWT-based authentication (access + refresh tokens)
- ELO rating system
- Game history tracking
- Leaderboard
- Guest account migration
- SQLite database

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Edit `.env` file with your configuration:

```
PORT=3001
DATABASE_PATH=./database/chess_auth.db
JWT_SECRET=your-secret-key
```

### 3. Run Database Migration

```bash
npm run migrate
```

### 4. Start Development Server

```bash
npm run dev
```

The service will start on `http://localhost:3001`

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login existing user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user info (protected)

### Users

- `GET /api/auth/users/:userId` - Get user by ID
- `GET /api/auth/users/username/:username` - Get user by username
- `GET /api/auth/leaderboard` - Get ELO leaderboard
- `GET /api/auth/elo-history/:userId` - Get ELO history for user

### Games

- `POST /api/games/complete` - Complete a game and update stats
- `GET /api/games/history/:userId` - Get game history for user
- `GET /api/games/:gameId` - Get specific game details
- `GET /api/games/:gameId/pgn` - Export game as PGN

## Database Schema

The service uses SQLite with the following tables:

- `users` - User accounts and stats
- `refresh_tokens` - JWT refresh tokens
- `games` - Completed games
- `friends` - Friend relationships
- `achievements` - Available achievements
- `user_achievements` - Unlocked achievements
- `matchmaking_queue` - Matchmaking system
- `online_presence` - Online status tracking
- `elo_history` - ELO rating changes
- `game_invitations` - Game invites

## Development

### Build for Production

```bash
npm run build
npm start
```

### Project Structure

```
src/
├── index.ts              # Express server entry point
├── types/                # TypeScript type definitions
├── services/
│   ├── database.ts       # Database connection
│   ├── authService.ts    # Authentication logic
│   └── eloService.ts     # ELO calculation
├── routes/
│   ├── auth.ts           # Auth endpoints
│   └── games.ts          # Game endpoints
└── middleware/
    └── auth.ts           # JWT middleware

database/
├── migrations/
│   └── 001_initial_schema.sql
└── migrate.ts            # Migration runner
```

## Integration with Chess Engine

The C++ chess server should call `POST /api/games/complete` when a game finishes to:
- Save game data
- Update player stats
- Update ELO ratings
- Check achievements

Example:

```bash
curl -X POST http://localhost:3001/api/games/complete \
  -H "Content-Type: application/json" \
  -d '{
    "game_id": "game123",
    "white_player_id": "user1",
    "black_player_id": "user2",
    "result": "white_wins",
    "pgn": "[Event \"Casual Game\"]...",
    "move_count": 42,
    "duration_seconds": 1200
  }'
```

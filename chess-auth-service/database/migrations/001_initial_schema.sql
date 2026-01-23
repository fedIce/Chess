-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  elo_rating INTEGER DEFAULT 1200,
  games_played INTEGER DEFAULT 0,
  wins INTEGER DEFAULT 0,
  losses INTEGER DEFAULT 0,
  draws INTEGER DEFAULT 0,
  guest_migrated_from TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_elo ON users(elo_rating DESC);

-- Refresh tokens table
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token);

-- Games table
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  white_player_id TEXT NOT NULL,
  black_player_id TEXT NOT NULL,
  winner_id TEXT,
  result TEXT CHECK(result IN ('white_wins', 'black_wins', 'draw', 'ongoing')) DEFAULT 'ongoing',
  pgn TEXT,
  fen TEXT,
  move_count INTEGER DEFAULT 0,
  duration_seconds INTEGER,
  time_control TEXT,
  is_rated BOOLEAN DEFAULT 1,
  started_at TEXT DEFAULT (datetime('now')),
  ended_at TEXT,
  FOREIGN KEY (white_player_id) REFERENCES users(id),
  FOREIGN KEY (black_player_id) REFERENCES users(id),
  FOREIGN KEY (winner_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_games_white_player ON games(white_player_id);
CREATE INDEX IF NOT EXISTS idx_games_black_player ON games(black_player_id);
CREATE INDEX IF NOT EXISTS idx_games_started_at ON games(started_at DESC);

-- Friends table
CREATE TABLE IF NOT EXISTS friends (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  friend_id TEXT NOT NULL,
  status TEXT CHECK(status IN ('pending', 'accepted', 'blocked')) DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(user_id, friend_id)
);

CREATE INDEX IF NOT EXISTS idx_friends_user_id ON friends(user_id);
CREATE INDEX IF NOT EXISTS idx_friends_friend_id ON friends(friend_id);

-- Achievements table
CREATE TABLE IF NOT EXISTS achievements (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  condition_type TEXT NOT NULL,
  condition_value INTEGER NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- User achievements table
CREATE TABLE IF NOT EXISTS user_achievements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  achievement_id TEXT NOT NULL,
  unlocked_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE,
  UNIQUE(user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);

-- Matchmaking queue table
CREATE TABLE IF NOT EXISTS matchmaking_queue (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  elo_rating INTEGER NOT NULL,
  time_control TEXT NOT NULL,
  min_elo INTEGER,
  max_elo INTEGER,
  joined_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_matchmaking_elo ON matchmaking_queue(elo_rating);
CREATE INDEX IF NOT EXISTS idx_matchmaking_joined_at ON matchmaking_queue(joined_at);

-- Online presence table
CREATE TABLE IF NOT EXISTS online_presence (
  user_id TEXT PRIMARY KEY,
  last_seen TEXT DEFAULT (datetime('now')),
  status TEXT CHECK(status IN ('online', 'in_game', 'away', 'offline')) DEFAULT 'online',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ELO history table
CREATE TABLE IF NOT EXISTS elo_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  game_id TEXT NOT NULL,
  old_elo INTEGER NOT NULL,
  new_elo INTEGER NOT NULL,
  elo_change INTEGER NOT NULL,
  opponent_elo INTEGER NOT NULL,
  result TEXT CHECK(result IN ('win', 'loss', 'draw')) NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_elo_history_user_id ON elo_history(user_id);
CREATE INDEX IF NOT EXISTS idx_elo_history_created_at ON elo_history(created_at DESC);

-- Game invitations table
CREATE TABLE IF NOT EXISTS game_invitations (
  id TEXT PRIMARY KEY,
  from_user_id TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  time_control TEXT NOT NULL,
  status TEXT CHECK(status IN ('pending', 'accepted', 'declined', 'expired')) DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_game_invitations_to_user ON game_invitations(to_user_id);
CREATE INDEX IF NOT EXISTS idx_game_invitations_status ON game_invitations(status);

-- Insert default achievements
INSERT OR IGNORE INTO achievements (id, name, description, icon, condition_type, condition_value) VALUES
  ('ach_first_win', 'First Victory', 'Win your first game', '🏆', 'wins', 1),
  ('ach_10_wins', 'Winning Streak', 'Win 10 games', '🔥', 'wins', 10),
  ('ach_50_games', 'Chess Enthusiast', 'Play 50 games', '♟️', 'games_played', 50),
  ('ach_100_games', 'Chess Master', 'Play 100 games', '👑', 'games_played', 100),
  ('ach_1500_elo', 'Rising Star', 'Reach 1500 ELO rating', '⭐', 'elo_rating', 1500),
  ('ach_1800_elo', 'Expert Player', 'Reach 1800 ELO rating', '💎', 'elo_rating', 1800),
  ('ach_2000_elo', 'Grandmaster', 'Reach 2000 ELO rating', '👔', 'elo_rating', 2000);

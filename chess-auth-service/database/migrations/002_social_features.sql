-- Game reactions table
CREATE TABLE IF NOT EXISTS game_reactions (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  from_user_id TEXT NOT NULL,
  reaction_type TEXT CHECK(reaction_type IN ('good_game', 'well_played', 'great_match', 'rematch')) NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(game_id, from_user_id, reaction_type)
);

CREATE INDEX IF NOT EXISTS idx_game_reactions_game_id ON game_reactions(game_id);
CREATE INDEX IF NOT EXISTS idx_game_reactions_from_user_id ON game_reactions(from_user_id);

-- Profile comments/kudos table
CREATE TABLE IF NOT EXISTS profile_comments (
  id TEXT PRIMARY KEY,
  profile_user_id TEXT NOT NULL,
  from_user_id TEXT NOT NULL,
  comment_type TEXT CHECK(comment_type IN ('comment', 'kudos', 'skilled_player', 'good_sport')) NOT NULL,
  content TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (profile_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_profile_comments_profile_user_id ON profile_comments(profile_user_id);
CREATE INDEX IF NOT EXISTS idx_profile_comments_from_user_id ON profile_comments(from_user_id);

-- Time control presets table
CREATE TABLE IF NOT EXISTS time_control_presets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT CHECK(category IN ('bullet', 'blitz', 'rapid', 'classical')) NOT NULL,
  main_time_seconds INTEGER NOT NULL,
  increment_seconds INTEGER NOT NULL,
  is_default BOOLEAN DEFAULT 1
);

-- Insert default time control presets
INSERT OR IGNORE INTO time_control_presets (id, name, category, main_time_seconds, increment_seconds, is_default) VALUES
  ('bullet_1_0', '1+0', 'bullet', 60, 0, 1),
  ('bullet_2_1', '2+1', 'bullet', 120, 1, 1),
  ('blitz_3_0', '3+0', 'blitz', 180, 0, 1),
  ('blitz_5_0', '5+0', 'blitz', 300, 0, 1),
  ('blitz_5_3', '5+3', 'blitz', 300, 3, 1),
  ('rapid_10_0', '10+0', 'rapid', 600, 0, 1),
  ('rapid_15_10', '15+10', 'rapid', 900, 10, 1),
  ('classical_30_0', '30+0', 'classical', 1800, 0, 1);

-- Add current_game_id column to online_presence if it doesn't exist
-- SQLite doesn't support IF NOT EXISTS for columns, so we'll use a workaround
-- This is safe to run multiple times - it will error silently if column exists
-- ALTER TABLE online_presence ADD COLUMN current_game_id TEXT;

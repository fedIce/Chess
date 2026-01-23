import { Request } from 'express';

export interface User {
  id: string;
  username: string;
  email: string | null;
  password_hash: string;
  elo_rating: number;
  games_played: number;
  wins: number;
  losses: number;
  draws: number;
  guest_migrated_from: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserPublic {
  id: string;
  username: string;
  email: string | null;
  elo_rating: number;
  games_played: number;
  wins: number;
  losses: number;
  draws: number;
  created_at: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  user: UserPublic;
}

export interface TokenPayload {
  user_id: string;
  username: string;
  type: 'access' | 'refresh';
}

export interface AuthRequest extends Request {
  user?: TokenPayload;
}

export interface RegisterData {
  username: string;
  password: string;
  email?: string;
  guest_id?: string;
}

export interface LoginData {
  username: string;
  password: string;
}

export interface GameResult {
  game_id: string;
  winner_id: string | null;
  loser_id: string | null;
  result: 'white_wins' | 'black_wins' | 'draw';
  white_player_id: string;
  black_player_id: string;
  pgn: string;
  move_count: number;
  duration_seconds: number;
}

export interface EloUpdate {
  player_id: string;
  old_elo: number;
  new_elo: number;
  opponent_elo: number;
  result: number; // 1 = win, 0.5 = draw, 0 = loss
}

export interface Friend {
  id: string;
  user_id: string;
  friend_id: string;
  status: 'pending' | 'accepted';
  created_at: string;
}

export interface FriendWithUser {
  id: string;
  friend_id: string;
  username: string;
  elo_rating: number;
  status: 'pending' | 'accepted';
  online: boolean;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition_type: string;
  condition_value: number;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
}

// Presence types
export type PresenceStatus = 'online' | 'in_game' | 'away' | 'offline';

export interface OnlinePresence {
  user_id: string;
  status: PresenceStatus;
  last_seen: string;
  current_game_id?: string;
}

export interface PresenceUpdate {
  user_id: string;
  status: PresenceStatus;
  game_id?: string;
}

export interface FriendWithStatus extends FriendWithUser {
  presence_status: PresenceStatus;
  current_game_id?: string;
}

// Game invitation types
export interface GameInvitation {
  id: string;
  from_user_id: string;
  to_user_id: string;
  from_username?: string;
  to_username?: string;
  time_control: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  created_at: string;
  expires_at: string;
}

// Social reaction types
export interface GameReaction {
  id: string;
  game_id: string;
  from_user_id: string;
  from_username?: string;
  reaction_type: 'good_game' | 'well_played' | 'great_match' | 'rematch';
  created_at: string;
}

export interface ProfileComment {
  id: string;
  profile_user_id: string;
  from_user_id: string;
  from_username?: string;
  comment_type: 'comment' | 'kudos' | 'skilled_player' | 'good_sport';
  content: string | null;
  created_at: string;
}

// Time control types
export interface TimeControlPreset {
  id: string;
  name: string;
  category: 'bullet' | 'blitz' | 'rapid' | 'classical';
  main_time_seconds: number;
  increment_seconds: number;
  is_default: boolean;
}

// AI Model types
export interface AIModel {
  id: string;
  name: string;
  endpoint_url: string;
  description: string;
  elo_min: number;
  elo_max: number;
  is_active: boolean;
}

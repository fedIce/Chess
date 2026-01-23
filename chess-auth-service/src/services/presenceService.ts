import { getDatabase } from './database';
import { OnlinePresence, PresenceStatus, PresenceUpdate } from '../types';

export class PresenceService {
  private db = getDatabase();

  // Update user presence status
  updatePresence(update: PresenceUpdate): void {
    const { user_id, status, game_id } = update;

    this.db.prepare(`
      INSERT INTO online_presence (user_id, status, last_seen)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        status = excluded.status,
        last_seen = excluded.last_seen
    `).run(user_id, status);

    // If we had a current_game_id column, we'd update it here
    // For now, game state is tracked via status = 'in_game'
  }

  // Get single user's presence
  getPresence(userId: string): OnlinePresence | null {
    const presence = this.db.prepare(`
      SELECT user_id, status, last_seen
      FROM online_presence
      WHERE user_id = ?
    `).get(userId) as OnlinePresence | undefined;

    return presence || null;
  }

  // Get presence for multiple users (batch query for friend lists)
  getBatchPresence(userIds: string[]): Map<string, OnlinePresence> {
    if (userIds.length === 0) {
      return new Map();
    }

    const placeholders = userIds.map(() => '?').join(',');
    const presences = this.db.prepare(`
      SELECT user_id, status, last_seen
      FROM online_presence
      WHERE user_id IN (${placeholders})
    `).all(...userIds) as OnlinePresence[];

    const presenceMap = new Map<string, OnlinePresence>();
    for (const presence of presences) {
      presenceMap.set(presence.user_id, presence);
    }

    return presenceMap;
  }

  // Mark user as connected (called by C++ server)
  userConnected(userId: string): void {
    this.updatePresence({ user_id: userId, status: 'online' });
  }

  // Mark user as disconnected
  userDisconnected(userId: string): void {
    this.updatePresence({ user_id: userId, status: 'offline' });
  }

  // Mark user as in a game
  userStartedGame(userId: string, gameId?: string): void {
    this.updatePresence({ user_id: userId, status: 'in_game', game_id: gameId });
  }

  // Mark user as finished with game (back to online)
  userEndedGame(userId: string): void {
    this.updatePresence({ user_id: userId, status: 'online' });
  }

  // Get list of online friends for a user (for real-time notifications)
  getOnlineFriends(userId: string): string[] {
    const friends = this.db.prepare(`
      SELECT f.friend_id
      FROM friends f
      JOIN online_presence p ON f.friend_id = p.user_id
      WHERE f.user_id = ?
        AND f.status = 'accepted'
        AND p.status IN ('online', 'in_game')
    `).all(userId) as { friend_id: string }[];

    return friends.map(f => f.friend_id);
  }

  // Get users who have this user as a friend (for notifying them of status changes)
  getUsersWhoFriended(userId: string): string[] {
    const users = this.db.prepare(`
      SELECT f.user_id
      FROM friends f
      JOIN online_presence p ON f.user_id = p.user_id
      WHERE f.friend_id = ?
        AND f.status = 'accepted'
        AND p.status IN ('online', 'in_game')
    `).all(userId) as { user_id: string }[];

    return users.map(u => u.user_id);
  }

  // Cleanup stale presence records (users who haven't been seen in a while)
  cleanupStalePresence(staleMinutes: number = 30): number {
    const result = this.db.prepare(`
      UPDATE online_presence
      SET status = 'offline'
      WHERE status != 'offline'
        AND datetime(last_seen) < datetime('now', '-' || ? || ' minutes')
    `).run(staleMinutes);

    return result.changes;
  }
}

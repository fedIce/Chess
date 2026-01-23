import { getDatabase } from './database';
import { PresenceService } from './presenceService';
import { Friend, FriendWithStatus, UserPublic, GameInvitation, PresenceStatus } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface FriendRequest {
  id: string;
  from_user_id: string;
  from_username: string;
  from_elo_rating: number;
  to_user_id: string;
  created_at: string;
}

export class SocialService {
  private db = getDatabase();
  private presenceService = new PresenceService();

  // Search users by username (partial match)
  searchUsers(query: string, excludeUserId: string, limit: number = 20): UserPublic[] {
    if (!query || query.length < 2) {
      return [];
    }

    const users = this.db.prepare(`
      SELECT id, username, email, elo_rating, games_played, wins, losses, draws, created_at
      FROM users
      WHERE username LIKE ?
        AND id != ?
      ORDER BY elo_rating DESC
      LIMIT ?
    `).all(`%${query}%`, excludeUserId, limit) as UserPublic[];

    return users;
  }

  // Send a friend request
  sendFriendRequest(fromUserId: string, toUserId: string): Friend | null {
    // Check if users are the same
    if (fromUserId === toUserId) {
      throw new Error('Cannot send friend request to yourself');
    }

    // Check if to user exists
    const toUser = this.db.prepare('SELECT id FROM users WHERE id = ?').get(toUserId);
    if (!toUser) {
      throw new Error('User not found');
    }

    // Check if friendship already exists (in either direction)
    const existingFriendship = this.db.prepare(`
      SELECT id, status FROM friends
      WHERE (user_id = ? AND friend_id = ?)
         OR (user_id = ? AND friend_id = ?)
    `).get(fromUserId, toUserId, toUserId, fromUserId) as { id: string; status: string } | undefined;

    if (existingFriendship) {
      if (existingFriendship.status === 'accepted') {
        throw new Error('Already friends');
      } else if (existingFriendship.status === 'pending') {
        throw new Error('Friend request already pending');
      } else if (existingFriendship.status === 'blocked') {
        throw new Error('Cannot send friend request');
      }
    }

    // Create friend request
    const id = uuidv4();
    this.db.prepare(`
      INSERT INTO friends (id, user_id, friend_id, status)
      VALUES (?, ?, ?, 'pending')
    `).run(id, fromUserId, toUserId);

    const friend = this.db.prepare(`
      SELECT id, user_id, friend_id, status, created_at
      FROM friends WHERE id = ?
    `).get(id) as Friend;

    return friend;
  }

  // Accept a friend request
  acceptFriendRequest(friendshipId: string, userId: string): void {
    // Verify the request exists and is directed at this user
    const request = this.db.prepare(`
      SELECT id, user_id, friend_id, status
      FROM friends
      WHERE id = ? AND friend_id = ? AND status = 'pending'
    `).get(friendshipId, userId) as Friend | undefined;

    if (!request) {
      throw new Error('Friend request not found or already processed');
    }

    // Update to accepted
    this.db.prepare(`
      UPDATE friends SET status = 'accepted' WHERE id = ?
    `).run(friendshipId);

    // Create reverse friendship so both users see each other as friends
    const reverseExists = this.db.prepare(`
      SELECT id FROM friends WHERE user_id = ? AND friend_id = ?
    `).get(userId, request.user_id);

    if (!reverseExists) {
      this.db.prepare(`
        INSERT INTO friends (id, user_id, friend_id, status)
        VALUES (?, ?, ?, 'accepted')
      `).run(uuidv4(), userId, request.user_id);
    }
  }

  // Reject/decline a friend request
  rejectFriendRequest(friendshipId: string, userId: string): void {
    const result = this.db.prepare(`
      DELETE FROM friends
      WHERE id = ? AND friend_id = ? AND status = 'pending'
    `).run(friendshipId, userId);

    if (result.changes === 0) {
      throw new Error('Friend request not found or already processed');
    }
  }

  // Remove a friend (unfriend)
  removeFriend(userId: string, friendId: string): void {
    // Remove both directions of the friendship
    const result = this.db.prepare(`
      DELETE FROM friends
      WHERE (user_id = ? AND friend_id = ?)
         OR (user_id = ? AND friend_id = ?)
    `).run(userId, friendId, friendId, userId);

    if (result.changes === 0) {
      throw new Error('Friendship not found');
    }
  }

  // Get friend list with presence status
  getFriendList(userId: string): FriendWithStatus[] {
    // Get all accepted friends where this user initiated or received the request
    const friends = this.db.prepare(`
      SELECT
        f.id,
        CASE WHEN f.user_id = ? THEN f.friend_id ELSE f.user_id END as friend_id,
        u.username,
        u.elo_rating,
        f.status,
        COALESCE(p.status, 'offline') as presence_status,
        NULL as current_game_id
      FROM friends f
      JOIN users u ON u.id = CASE WHEN f.user_id = ? THEN f.friend_id ELSE f.user_id END
      LEFT JOIN online_presence p ON p.user_id = u.id
      WHERE (f.user_id = ? OR f.friend_id = ?)
        AND f.status = 'accepted'
      GROUP BY u.id
      ORDER BY
        CASE WHEN COALESCE(p.status, 'offline') = 'online' THEN 0
             WHEN COALESCE(p.status, 'offline') = 'in_game' THEN 1
             ELSE 2 END,
        u.username ASC
    `).all(userId, userId, userId, userId) as (FriendWithStatus & { presence_status: string })[];

    // Convert presence_status string to proper type and add online boolean
    return friends.map(f => ({
      ...f,
      presence_status: f.presence_status as PresenceStatus,
      online: f.presence_status === 'online' || f.presence_status === 'in_game'
    }));
  }

  // Get pending friend requests received by this user
  getPendingRequests(userId: string): FriendRequest[] {
    const requests = this.db.prepare(`
      SELECT
        f.id,
        f.user_id as from_user_id,
        u.username as from_username,
        u.elo_rating as from_elo_rating,
        f.friend_id as to_user_id,
        f.created_at
      FROM friends f
      JOIN users u ON u.id = f.user_id
      WHERE f.friend_id = ? AND f.status = 'pending'
      ORDER BY f.created_at DESC
    `).all(userId) as FriendRequest[];

    return requests;
  }

  // Get pending friend requests sent by this user
  getSentRequests(userId: string): FriendRequest[] {
    const requests = this.db.prepare(`
      SELECT
        f.id,
        f.user_id as from_user_id,
        u_from.username as from_username,
        u_from.elo_rating as from_elo_rating,
        f.friend_id as to_user_id,
        u_to.username as to_username,
        f.created_at
      FROM friends f
      JOIN users u_from ON u_from.id = f.user_id
      JOIN users u_to ON u_to.id = f.friend_id
      WHERE f.user_id = ? AND f.status = 'pending'
      ORDER BY f.created_at DESC
    `).all(userId) as (FriendRequest & { to_username: string })[];

    return requests;
  }

  // Cancel a sent friend request
  cancelFriendRequest(friendshipId: string, userId: string): void {
    const result = this.db.prepare(`
      DELETE FROM friends
      WHERE id = ? AND user_id = ? AND status = 'pending'
    `).run(friendshipId, userId);

    if (result.changes === 0) {
      throw new Error('Friend request not found or already processed');
    }
  }

  // Check if two users are friends
  areFriends(userId1: string, userId2: string): boolean {
    const friendship = this.db.prepare(`
      SELECT id FROM friends
      WHERE ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?))
        AND status = 'accepted'
    `).get(userId1, userId2, userId2, userId1);

    return !!friendship;
  }

  // Get user profile by ID
  getUserProfile(userId: string): UserPublic | null {
    const user = this.db.prepare(`
      SELECT id, username, email, elo_rating, games_played, wins, losses, draws, created_at
      FROM users WHERE id = ?
    `).get(userId) as UserPublic | undefined;

    return user || null;
  }

  // ==========================================
  // Game Invitation Methods
  // ==========================================

  // Send a game invitation
  sendGameInvitation(fromUserId: string, toUserId: string, timeControl: string): GameInvitation {
    // Validate users are friends
    if (!this.areFriends(fromUserId, toUserId)) {
      throw new Error('Can only invite friends to games');
    }

    // Check recipient is online and not already in a game
    const presence = this.presenceService.getPresence(toUserId);
    if (!presence || presence.status === 'offline') {
      throw new Error('User is not online');
    }
    if (presence.status === 'in_game') {
      throw new Error('User is currently in a game');
    }

    // Cancel any existing pending invitations from this user to this recipient
    this.db.prepare(`
      UPDATE game_invitations
      SET status = 'expired'
      WHERE from_user_id = ? AND to_user_id = ? AND status = 'pending'
    `).run(fromUserId, toUserId);

    // Create invitation (expires in 5 minutes)
    const id = uuidv4();
    this.db.prepare(`
      INSERT INTO game_invitations (id, from_user_id, to_user_id, time_control, expires_at)
      VALUES (?, ?, ?, ?, datetime('now', '+5 minutes'))
    `).run(id, fromUserId, toUserId, timeControl);

    const invitation = this.db.prepare(`
      SELECT
        gi.id, gi.from_user_id, gi.to_user_id, gi.time_control,
        gi.status, gi.created_at, gi.expires_at,
        u.username as from_username
      FROM game_invitations gi
      JOIN users u ON u.id = gi.from_user_id
      WHERE gi.id = ?
    `).get(id) as GameInvitation;

    return invitation;
  }

  // Accept a game invitation
  acceptGameInvitation(invitationId: string, userId: string): GameInvitation {
    // Get and validate invitation
    const invitation = this.db.prepare(`
      SELECT id, from_user_id, to_user_id, time_control, status, expires_at
      FROM game_invitations
      WHERE id = ? AND to_user_id = ?
    `).get(invitationId, userId) as GameInvitation | undefined;

    if (!invitation) {
      throw new Error('Invitation not found');
    }

    if (invitation.status !== 'pending') {
      throw new Error('Invitation is no longer valid');
    }

    // Check if expired
    const now = new Date();
    const expiresAt = new Date(invitation.expires_at);
    if (now > expiresAt) {
      this.db.prepare(`UPDATE game_invitations SET status = 'expired' WHERE id = ?`).run(invitationId);
      throw new Error('Invitation has expired');
    }

    // Update status to accepted
    this.db.prepare(`UPDATE game_invitations SET status = 'accepted' WHERE id = ?`).run(invitationId);

    return {
      ...invitation,
      status: 'accepted'
    };
  }

  // Decline a game invitation
  declineGameInvitation(invitationId: string, userId: string): void {
    const result = this.db.prepare(`
      UPDATE game_invitations
      SET status = 'declined'
      WHERE id = ? AND to_user_id = ? AND status = 'pending'
    `).run(invitationId, userId);

    if (result.changes === 0) {
      throw new Error('Invitation not found or already processed');
    }
  }

  // Get pending invitations for a user
  getPendingInvitations(userId: string): GameInvitation[] {
    // First, expire old invitations
    this.db.prepare(`
      UPDATE game_invitations
      SET status = 'expired'
      WHERE status = 'pending' AND datetime(expires_at) < datetime('now')
    `).run();

    // Get pending invitations
    const invitations = this.db.prepare(`
      SELECT
        gi.id, gi.from_user_id, gi.to_user_id, gi.time_control,
        gi.status, gi.created_at, gi.expires_at,
        u.username as from_username
      FROM game_invitations gi
      JOIN users u ON u.id = gi.from_user_id
      WHERE gi.to_user_id = ? AND gi.status = 'pending'
      ORDER BY gi.created_at DESC
    `).all(userId) as GameInvitation[];

    return invitations;
  }

  // Get sent invitations that are still pending
  getSentInvitations(userId: string): GameInvitation[] {
    const invitations = this.db.prepare(`
      SELECT
        gi.id, gi.from_user_id, gi.to_user_id, gi.time_control,
        gi.status, gi.created_at, gi.expires_at,
        u.username as to_username
      FROM game_invitations gi
      JOIN users u ON u.id = gi.to_user_id
      WHERE gi.from_user_id = ? AND gi.status = 'pending'
      ORDER BY gi.created_at DESC
    `).all(userId) as (GameInvitation & { to_username: string })[];

    return invitations;
  }

  // ==========================================
  // Game Reactions Methods
  // ==========================================

  // Add a reaction to a game
  addGameReaction(gameId: string, fromUserId: string, reactionType: string): void {
    const validTypes = ['good_game', 'well_played', 'great_match', 'rematch'];
    if (!validTypes.includes(reactionType)) {
      throw new Error('Invalid reaction type');
    }

    // Verify user was a participant in the game
    const game = this.db.prepare(`
      SELECT id FROM games
      WHERE id = ? AND (white_player_id = ? OR black_player_id = ?)
    `).get(gameId, fromUserId, fromUserId);

    if (!game) {
      throw new Error('You must be a participant to react to this game');
    }

    const id = uuidv4();
    try {
      this.db.prepare(`
        INSERT INTO game_reactions (id, game_id, from_user_id, reaction_type)
        VALUES (?, ?, ?, ?)
      `).run(id, gameId, fromUserId, reactionType);
    } catch (err: any) {
      if (err.message?.includes('UNIQUE constraint failed')) {
        throw new Error('You already added this reaction');
      }
      throw err;
    }
  }

  // Remove a reaction from a game
  removeGameReaction(gameId: string, fromUserId: string, reactionType: string): void {
    const result = this.db.prepare(`
      DELETE FROM game_reactions
      WHERE game_id = ? AND from_user_id = ? AND reaction_type = ?
    `).run(gameId, fromUserId, reactionType);

    if (result.changes === 0) {
      throw new Error('Reaction not found');
    }
  }

  // Get reactions for a game
  getGameReactions(gameId: string): { reaction_type: string; count: number; users: string[] }[] {
    const reactions = this.db.prepare(`
      SELECT
        gr.reaction_type,
        COUNT(*) as count,
        GROUP_CONCAT(u.username) as usernames
      FROM game_reactions gr
      JOIN users u ON u.id = gr.from_user_id
      WHERE gr.game_id = ?
      GROUP BY gr.reaction_type
    `).all(gameId) as { reaction_type: string; count: number; usernames: string }[];

    return reactions.map(r => ({
      reaction_type: r.reaction_type,
      count: r.count,
      users: r.usernames ? r.usernames.split(',') : []
    }));
  }

  // Get user's reactions for a game
  getUserGameReactions(gameId: string, userId: string): string[] {
    const reactions = this.db.prepare(`
      SELECT reaction_type FROM game_reactions
      WHERE game_id = ? AND from_user_id = ?
    `).all(gameId, userId) as { reaction_type: string }[];

    return reactions.map(r => r.reaction_type);
  }

  // ==========================================
  // Profile Comments Methods
  // ==========================================

  // Add a comment/kudos to a profile
  addProfileComment(
    profileUserId: string,
    fromUserId: string,
    commentType: string,
    content?: string
  ): void {
    if (profileUserId === fromUserId) {
      throw new Error('Cannot comment on your own profile');
    }

    const validTypes = ['comment', 'kudos', 'skilled_player', 'good_sport'];
    if (!validTypes.includes(commentType)) {
      throw new Error('Invalid comment type');
    }

    // If it's a comment type, content is required
    if (commentType === 'comment' && (!content || content.trim().length === 0)) {
      throw new Error('Comment content is required');
    }

    // Limit content length
    if (content && content.length > 500) {
      throw new Error('Comment too long (max 500 characters)');
    }

    const id = uuidv4();
    this.db.prepare(`
      INSERT INTO profile_comments (id, profile_user_id, from_user_id, comment_type, content)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, profileUserId, fromUserId, commentType, content || null);
  }

  // Delete a profile comment (only author can delete)
  deleteProfileComment(commentId: string, userId: string): void {
    const result = this.db.prepare(`
      DELETE FROM profile_comments
      WHERE id = ? AND from_user_id = ?
    `).run(commentId, userId);

    if (result.changes === 0) {
      throw new Error('Comment not found or you cannot delete it');
    }
  }

  // Get comments for a profile
  getProfileComments(profileUserId: string, limit: number = 50): {
    id: string;
    from_user_id: string;
    from_username: string;
    comment_type: string;
    content: string | null;
    created_at: string;
  }[] {
    const comments = this.db.prepare(`
      SELECT
        pc.id, pc.from_user_id, u.username as from_username,
        pc.comment_type, pc.content, pc.created_at
      FROM profile_comments pc
      JOIN users u ON u.id = pc.from_user_id
      WHERE pc.profile_user_id = ?
      ORDER BY pc.created_at DESC
      LIMIT ?
    `).all(profileUserId, limit) as {
      id: string;
      from_user_id: string;
      from_username: string;
      comment_type: string;
      content: string | null;
      created_at: string;
    }[];

    return comments;
  }

  // Get kudos summary for a profile
  getProfileKudosSummary(profileUserId: string): { type: string; count: number }[] {
    const kudos = this.db.prepare(`
      SELECT comment_type as type, COUNT(*) as count
      FROM profile_comments
      WHERE profile_user_id = ? AND comment_type != 'comment'
      GROUP BY comment_type
    `).all(profileUserId) as { type: string; count: number }[];

    return kudos;
  }

  // ==========================================
  // Time Control Methods
  // ==========================================

  // Get all time control presets
  getTimeControlPresets(): {
    id: string;
    name: string;
    category: string;
    main_time_seconds: number;
    increment_seconds: number;
    is_default: boolean;
  }[] {
    const presets = this.db.prepare(`
      SELECT id, name, category, main_time_seconds, increment_seconds, is_default
      FROM time_control_presets
      ORDER BY
        CASE category
          WHEN 'bullet' THEN 1
          WHEN 'blitz' THEN 2
          WHEN 'rapid' THEN 3
          WHEN 'classical' THEN 4
        END,
        main_time_seconds ASC
    `).all() as {
      id: string;
      name: string;
      category: string;
      main_time_seconds: number;
      increment_seconds: number;
      is_default: number;
    }[];

    return presets.map(p => ({
      ...p,
      is_default: p.is_default === 1
    }));
  }
}

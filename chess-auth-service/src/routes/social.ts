import { Router, Response } from 'express';
import { SocialService } from '../services/socialService';
import { AuthRequest } from '../types';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const socialService = new SocialService();

// All social routes require authentication
router.use(authenticateToken);

// ==========================================
// User Search
// ==========================================

// Search users by username
router.get('/users/search', (req: AuthRequest, res: Response) => {
  try {
    const query = req.query.q as string;
    const limit = parseInt(req.query.limit as string) || 20;

    if (!query || query.length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters' });
    }

    const users = socialService.searchUsers(query, req.user!.user_id, limit);

    res.json({ users });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get user profile by ID
router.get('/users/:userId', (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const profile = socialService.getUserProfile(userId);

    if (!profile) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if current user is friends with this user
    const areFriends = socialService.areFriends(req.user!.user_id, userId);

    res.json({
      ...profile,
      is_friend: areFriends,
      is_self: req.user!.user_id === userId
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// Friends
// ==========================================

// Get friend list with presence status
router.get('/friends', (req: AuthRequest, res: Response) => {
  try {
    const friends = socialService.getFriendList(req.user!.user_id);
    res.json({ friends });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get pending friend requests (received)
router.get('/friends/pending', (req: AuthRequest, res: Response) => {
  try {
    const requests = socialService.getPendingRequests(req.user!.user_id);
    res.json({ requests });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get sent friend requests
router.get('/friends/sent', (req: AuthRequest, res: Response) => {
  try {
    const requests = socialService.getSentRequests(req.user!.user_id);
    res.json({ requests });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Send a friend request
router.post('/friends/request', (req: AuthRequest, res: Response) => {
  try {
    const { to_user_id } = req.body;

    if (!to_user_id) {
      return res.status(400).json({ error: 'to_user_id is required' });
    }

    const friendship = socialService.sendFriendRequest(req.user!.user_id, to_user_id);

    res.status(201).json({
      success: true,
      friendship,
      message: 'Friend request sent'
    });
  } catch (error: any) {
    if (error.message === 'User not found' ||
        error.message === 'Already friends' ||
        error.message === 'Friend request already pending' ||
        error.message === 'Cannot send friend request to yourself') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// Accept a friend request
router.post('/friends/accept/:friendshipId', (req: AuthRequest, res: Response) => {
  try {
    const { friendshipId } = req.params;

    socialService.acceptFriendRequest(friendshipId, req.user!.user_id);

    res.json({
      success: true,
      message: 'Friend request accepted'
    });
  } catch (error: any) {
    if (error.message === 'Friend request not found or already processed') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// Reject/decline a friend request
router.post('/friends/reject/:friendshipId', (req: AuthRequest, res: Response) => {
  try {
    const { friendshipId } = req.params;

    socialService.rejectFriendRequest(friendshipId, req.user!.user_id);

    res.json({
      success: true,
      message: 'Friend request rejected'
    });
  } catch (error: any) {
    if (error.message === 'Friend request not found or already processed') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// Cancel a sent friend request
router.delete('/friends/request/:friendshipId', (req: AuthRequest, res: Response) => {
  try {
    const { friendshipId } = req.params;

    socialService.cancelFriendRequest(friendshipId, req.user!.user_id);

    res.json({
      success: true,
      message: 'Friend request cancelled'
    });
  } catch (error: any) {
    if (error.message === 'Friend request not found or already processed') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// Remove a friend (unfriend)
router.delete('/friends/:friendId', (req: AuthRequest, res: Response) => {
  try {
    const { friendId } = req.params;

    socialService.removeFriend(req.user!.user_id, friendId);

    res.json({
      success: true,
      message: 'Friend removed'
    });
  } catch (error: any) {
    if (error.message === 'Friendship not found') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// Game Invitations
// ==========================================

// Get pending invitations received
router.get('/invitations/pending', (req: AuthRequest, res: Response) => {
  try {
    const invitations = socialService.getPendingInvitations(req.user!.user_id);
    res.json({ invitations });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get sent invitations
router.get('/invitations/sent', (req: AuthRequest, res: Response) => {
  try {
    const invitations = socialService.getSentInvitations(req.user!.user_id);
    res.json({ invitations });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Send a game invitation
router.post('/invitations/send', (req: AuthRequest, res: Response) => {
  try {
    const { to_user_id, time_control } = req.body;

    if (!to_user_id) {
      return res.status(400).json({ error: 'to_user_id is required' });
    }

    if (!time_control) {
      return res.status(400).json({ error: 'time_control is required' });
    }

    const invitation = socialService.sendGameInvitation(
      req.user!.user_id,
      to_user_id,
      time_control
    );

    res.status(201).json({
      success: true,
      invitation,
      message: 'Game invitation sent'
    });
  } catch (error: any) {
    if (error.message === 'Can only invite friends to games' ||
        error.message === 'User is not online' ||
        error.message === 'User is currently in a game') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// Accept a game invitation
router.post('/invitations/accept/:invitationId', (req: AuthRequest, res: Response) => {
  try {
    const { invitationId } = req.params;

    const invitation = socialService.acceptGameInvitation(invitationId, req.user!.user_id);

    res.json({
      success: true,
      invitation,
      message: 'Invitation accepted'
    });
  } catch (error: any) {
    if (error.message === 'Invitation not found' ||
        error.message === 'Invitation is no longer valid' ||
        error.message === 'Invitation has expired') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// Decline a game invitation
router.post('/invitations/decline/:invitationId', (req: AuthRequest, res: Response) => {
  try {
    const { invitationId } = req.params;

    socialService.declineGameInvitation(invitationId, req.user!.user_id);

    res.json({
      success: true,
      message: 'Invitation declined'
    });
  } catch (error: any) {
    if (error.message === 'Invitation not found or already processed') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// Game Reactions
// ==========================================

// Get reactions for a game
router.get('/games/:gameId/reactions', (req: AuthRequest, res: Response) => {
  try {
    const { gameId } = req.params;
    const reactions = socialService.getGameReactions(gameId);
    const userReactions = socialService.getUserGameReactions(gameId, req.user!.user_id);

    res.json({ reactions, user_reactions: userReactions });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Add a reaction to a game
router.post('/games/:gameId/reactions', (req: AuthRequest, res: Response) => {
  try {
    const { gameId } = req.params;
    const { reaction_type } = req.body;

    if (!reaction_type) {
      return res.status(400).json({ error: 'reaction_type is required' });
    }

    socialService.addGameReaction(gameId, req.user!.user_id, reaction_type);

    res.status(201).json({
      success: true,
      message: 'Reaction added'
    });
  } catch (error: any) {
    if (error.message === 'Invalid reaction type' ||
        error.message === 'You must be a participant to react to this game' ||
        error.message === 'You already added this reaction') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// Remove a reaction from a game
router.delete('/games/:gameId/reactions/:reactionType', (req: AuthRequest, res: Response) => {
  try {
    const { gameId, reactionType } = req.params;

    socialService.removeGameReaction(gameId, req.user!.user_id, reactionType);

    res.json({
      success: true,
      message: 'Reaction removed'
    });
  } catch (error: any) {
    if (error.message === 'Reaction not found') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// Profile Comments
// ==========================================

// Get comments for a profile
router.get('/profiles/:userId/comments', (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;

    const comments = socialService.getProfileComments(userId, limit);
    const kudosSummary = socialService.getProfileKudosSummary(userId);

    res.json({ comments, kudos_summary: kudosSummary });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Add a comment/kudos to a profile
router.post('/profiles/:userId/comments', (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const { comment_type, content } = req.body;

    if (!comment_type) {
      return res.status(400).json({ error: 'comment_type is required' });
    }

    socialService.addProfileComment(userId, req.user!.user_id, comment_type, content);

    res.status(201).json({
      success: true,
      message: 'Comment added'
    });
  } catch (error: any) {
    if (error.message === 'Cannot comment on your own profile' ||
        error.message === 'Invalid comment type' ||
        error.message === 'Comment content is required' ||
        error.message === 'Comment too long (max 500 characters)') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// Delete a profile comment
router.delete('/comments/:commentId', (req: AuthRequest, res: Response) => {
  try {
    const { commentId } = req.params;

    socialService.deleteProfileComment(commentId, req.user!.user_id);

    res.json({
      success: true,
      message: 'Comment deleted'
    });
  } catch (error: any) {
    if (error.message === 'Comment not found or you cannot delete it') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// Time Controls
// ==========================================

// Get time control presets (public, but still requires auth for consistency)
router.get('/config/time-controls', (req: AuthRequest, res: Response) => {
  try {
    const presets = socialService.getTimeControlPresets();
    res.json({ presets });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

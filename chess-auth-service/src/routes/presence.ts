import { Router, Response } from 'express';
import { PresenceService } from '../services/presenceService';
import { AuthRequest } from '../types';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const presenceService = new PresenceService();

// Internal API key for C++ server (should match server config)
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY || 'chess-internal-key';

// Middleware to verify internal API calls from C++ server
const verifyInternalCall = (req: any, res: Response, next: any) => {
  const apiKey = req.headers['x-internal-api-key'];
  if (apiKey !== INTERNAL_API_KEY) {
    return res.status(403).json({ error: 'Forbidden: Invalid internal API key' });
  }
  next();
};

// ==========================================
// Internal endpoints (called by C++ server)
// ==========================================

// User connected to WebSocket
router.post('/connect', verifyInternalCall, (req, res: Response) => {
  try {
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    presenceService.userConnected(user_id);

    // Get list of online friends to notify about this user coming online
    const friendsToNotify = presenceService.getUsersWhoFriended(user_id);

    res.json({
      success: true,
      friends_to_notify: friendsToNotify
    });
  } catch (error: any) {
    console.error('Error in /connect:', error);
    res.status(500).json({ error: error.message });
  }
});

// User disconnected from WebSocket
router.post('/disconnect', verifyInternalCall, (req, res: Response) => {
  try {
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    presenceService.userDisconnected(user_id);

    // Get list of online friends to notify about this user going offline
    const friendsToNotify = presenceService.getUsersWhoFriended(user_id);

    res.json({
      success: true,
      friends_to_notify: friendsToNotify
    });
  } catch (error: any) {
    console.error('Error in /disconnect:', error);
    res.status(500).json({ error: error.message });
  }
});

// User started a game
router.post('/game-start', verifyInternalCall, (req, res: Response) => {
  try {
    const { user_id, game_id } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    presenceService.userStartedGame(user_id, game_id);

    // Get list of online friends to notify
    const friendsToNotify = presenceService.getUsersWhoFriended(user_id);

    res.json({
      success: true,
      friends_to_notify: friendsToNotify
    });
  } catch (error: any) {
    console.error('Error in /game-start:', error);
    res.status(500).json({ error: error.message });
  }
});

// User ended a game
router.post('/game-end', verifyInternalCall, (req, res: Response) => {
  try {
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    presenceService.userEndedGame(user_id);

    // Get list of online friends to notify
    const friendsToNotify = presenceService.getUsersWhoFriended(user_id);

    res.json({
      success: true,
      friends_to_notify: friendsToNotify
    });
  } catch (error: any) {
    console.error('Error in /game-end:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// Public/Protected endpoints
// ==========================================

// Get single user's presence status
router.get('/status/:userId', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const presence = presenceService.getPresence(userId);

    if (!presence) {
      return res.json({
        user_id: userId,
        status: 'offline',
        last_seen: null
      });
    }

    res.json(presence);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get presence for multiple users (batch query)
router.get('/batch', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const userIdsParam = req.query.userIds as string;

    if (!userIdsParam) {
      return res.status(400).json({ error: 'userIds query parameter is required' });
    }

    const userIds = userIdsParam.split(',').filter(id => id.trim());

    if (userIds.length === 0) {
      return res.json({ presences: {} });
    }

    if (userIds.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 user IDs allowed' });
    }

    const presenceMap = presenceService.getBatchPresence(userIds);

    // Convert Map to object for JSON response
    const presences: Record<string, any> = {};
    for (const userId of userIds) {
      const presence = presenceMap.get(userId);
      presences[userId] = presence || { user_id: userId, status: 'offline', last_seen: null };
    }

    res.json({ presences });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Cleanup stale presence records (admin/maintenance endpoint)
router.post('/cleanup', verifyInternalCall, (req, res: Response) => {
  try {
    const staleMinutes = parseInt(req.body.stale_minutes) || 30;
    const updated = presenceService.cleanupStalePresence(staleMinutes);

    res.json({
      success: true,
      records_updated: updated
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

// ==========================================
// Internal friend list endpoint (for C++ server)
// ==========================================
import { Router as InternalRouter } from 'express';
import { SocialService } from '../services/socialService';

export const internalRouter = InternalRouter();
const socialService = new SocialService();

// Get friend IDs for a user (internal endpoint for C++ server)
internalRouter.get('/friends/:userId', verifyInternalCall, (req, res: Response) => {
  try {
    const { userId } = req.params;
    const friends = socialService.getFriendList(userId);

    // Return just the friend IDs
    const friendIds = friends.map(f => f.friend_id);

    res.json({
      success: true,
      friend_ids: friendIds
    });
  } catch (error: any) {
    console.error('Error fetching friends:', error);
    res.status(500).json({ error: error.message });
  }
});

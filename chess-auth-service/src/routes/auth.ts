import { Router, Response } from 'express';
import { AuthService } from '../services/authService';
import { EloService } from '../services/eloService';
import { AuthRequest } from '../types';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const authService = new AuthService();
const eloService = new EloService();

// Register new user
router.post('/register', async (req, res: Response) => {
  try {
    const { username, password, email, guest_id } = req.body;

    const result = await authService.register({ username, password, email, guest_id });

    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Login existing user
router.post('/login', async (req, res: Response) => {
  try {
    const { username, password } = req.body;

    const result = await authService.login({ username, password });

    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
});

// Refresh access token
router.post('/refresh', async (req, res: Response) => {
  try {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const result = await authService.refreshAccessToken(refresh_token);

    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
});

// Logout user
router.post('/logout', (req, res: Response) => {
  try {
    const { refresh_token } = req.body;

    if (refresh_token) {
      authService.logout(refresh_token);
    }

    res.json({ message: 'Logged out successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get current user info (protected route)
router.get('/me', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const user = authService.getUserById(req.user.user_id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get user by ID
router.get('/users/:userId', (req, res: Response) => {
  try {
    const { userId } = req.params;
    const user = authService.getUserById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get user by username
router.get('/users/username/:username', (req, res: Response) => {
  try {
    const { username } = req.params;
    const user = authService.getUserByUsername(username);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get leaderboard
router.get('/leaderboard', (req, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 100;
    const offset = parseInt(req.query.offset as string) || 0;

    const leaderboard = eloService.getLeaderboard(limit, offset);

    res.json({ leaderboard });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get ELO history for user
router.get('/elo-history/:userId', (req, res: Response) => {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit as string) || 20;

    const history = eloService.getEloHistory(userId, limit);

    res.json({ history });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

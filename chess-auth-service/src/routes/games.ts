import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../services/database';
import { AuthService } from '../services/authService';
import { EloService } from '../services/eloService';
import { AuthRequest } from '../types';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const db = getDatabase();
const authService = new AuthService();
const eloService = new EloService();

// Save game result (called by C++ server)
router.post('/complete', async (req, res: Response) => {
  try {
    const {
      game_id,
      white_player_id,
      black_player_id,
      result,
      pgn,
      fen,
      move_count,
      duration_seconds,
      time_control,
      is_rated = true
    } = req.body;

    // Validate required fields
    if (!game_id || !white_player_id || !black_player_id || !result) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Determine winner
    let winnerId = null;
    if (result === 'white_wins') {
      winnerId = white_player_id;
    } else if (result === 'black_wins') {
      winnerId = black_player_id;
    }

    // Save game to database
    db.prepare(`
      INSERT INTO games (
        id, white_player_id, black_player_id, winner_id, result,
        pgn, fen, move_count, duration_seconds, time_control, is_rated, ended_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `).run(
      game_id,
      white_player_id,
      black_player_id,
      winnerId,
      result,
      pgn || null,
      fen || null,
      move_count || 0,
      duration_seconds || 0,
      time_control || 'unlimited',
      is_rated ? 1 : 0
    );

    // Update user stats
    if (result === 'white_wins') {
      authService.updateUserStats(white_player_id, 'win');
      authService.updateUserStats(black_player_id, 'loss');
    } else if (result === 'black_wins') {
      authService.updateUserStats(black_player_id, 'win');
      authService.updateUserStats(white_player_id, 'loss');
    } else {
      authService.updateUserStats(white_player_id, 'draw');
      authService.updateUserStats(black_player_id, 'draw');
    }

    // Update ELO ratings if rated game
    let eloUpdates = null;
    if (is_rated) {
      eloUpdates = eloService.updateEloRatings(
        white_player_id,
        black_player_id,
        result,
        game_id
      );
    }

    // Check for achievement unlocks
    // TODO: Implement achievement checking

    res.json({
      success: true,
      game_id,
      elo_updates: eloUpdates
    });
  } catch (error: any) {
    console.error('Error completing game:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get game history for a user
router.get('/history/:userId', (req, res: Response) => {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;

    const games = db.prepare(`
      SELECT
        g.*,
        w.username as white_username,
        b.username as black_username
      FROM games g
      JOIN users w ON g.white_player_id = w.id
      JOIN users b ON g.black_player_id = b.id
      WHERE g.white_player_id = ? OR g.black_player_id = ?
      ORDER BY g.ended_at DESC
      LIMIT ? OFFSET ?
    `).all(userId, userId, limit, offset);

    res.json({ games });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get specific game details
router.get('/:gameId', (req, res: Response) => {
  try {
    const { gameId } = req.params;

    const game = db.prepare(`
      SELECT
        g.*,
        w.username as white_username,
        w.elo_rating as white_elo,
        b.username as black_username,
        b.elo_rating as black_elo
      FROM games g
      JOIN users w ON g.white_player_id = w.id
      JOIN users b ON g.black_player_id = b.id
      WHERE g.id = ?
    `).get(gameId);

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    res.json({ game });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Export game as PGN
router.get('/:gameId/pgn', (req, res: Response) => {
  try {
    const { gameId } = req.params;

    const game = db.prepare('SELECT pgn FROM games WHERE id = ?').get(gameId) as { pgn: string } | undefined;

    if (!game || !game.pgn) {
      return res.status(404).json({ error: 'Game PGN not found' });
    }

    res.setHeader('Content-Type', 'application/x-chess-pgn');
    res.setHeader('Content-Disposition', `attachment; filename="${gameId}.pgn"`);
    res.send(game.pgn);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

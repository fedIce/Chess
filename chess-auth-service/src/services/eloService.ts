import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './database';
import { EloUpdate } from '../types';

const K_FACTOR = 32; // Standard K-factor for chess ELO

export class EloService {
  private db = getDatabase();

  // Calculate expected score
  private calculateExpectedScore(playerElo: number, opponentElo: number): number {
    return 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  }

  // Calculate new ELO rating
  private calculateNewElo(currentElo: number, expectedScore: number, actualScore: number): number {
    return Math.round(currentElo + K_FACTOR * (actualScore - expectedScore));
  }

  // Update ELO ratings for both players after a game
  updateEloRatings(
    whitePlayerId: string,
    blackPlayerId: string,
    result: 'white_wins' | 'black_wins' | 'draw',
    gameId: string
  ): { white: EloUpdate; black: EloUpdate } {
    // Get current ELO ratings
    const whitePlayer = this.db.prepare('SELECT elo_rating FROM users WHERE id = ?').get(whitePlayerId) as { elo_rating: number };
    const blackPlayer = this.db.prepare('SELECT elo_rating FROM users WHERE id = ?').get(blackPlayerId) as { elo_rating: number };

    const whiteElo = whitePlayer.elo_rating;
    const blackElo = blackPlayer.elo_rating;

    // Calculate expected scores
    const whiteExpected = this.calculateExpectedScore(whiteElo, blackElo);
    const blackExpected = this.calculateExpectedScore(blackElo, whiteElo);

    // Determine actual scores
    let whiteActual: number, blackActual: number;
    if (result === 'white_wins') {
      whiteActual = 1;
      blackActual = 0;
    } else if (result === 'black_wins') {
      whiteActual = 0;
      blackActual = 1;
    } else {
      whiteActual = 0.5;
      blackActual = 0.5;
    }

    // Calculate new ELO ratings
    const whiteNewElo = this.calculateNewElo(whiteElo, whiteExpected, whiteActual);
    const blackNewElo = this.calculateNewElo(blackElo, blackExpected, blackActual);

    // Update ELO in database
    this.db.prepare('UPDATE users SET elo_rating = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .run(whiteNewElo, whitePlayerId);
    this.db.prepare('UPDATE users SET elo_rating = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .run(blackNewElo, blackPlayerId);

    // Record ELO history
    const whiteResultType = whiteActual === 1 ? 'win' : whiteActual === 0.5 ? 'draw' : 'loss';
    const blackResultType = blackActual === 1 ? 'win' : blackActual === 0.5 ? 'draw' : 'loss';

    this.db.prepare(`
      INSERT INTO elo_history (id, user_id, game_id, old_elo, new_elo, elo_change, opponent_elo, result)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      uuidv4(),
      whitePlayerId,
      gameId,
      whiteElo,
      whiteNewElo,
      whiteNewElo - whiteElo,
      blackElo,
      whiteResultType
    );

    this.db.prepare(`
      INSERT INTO elo_history (id, user_id, game_id, old_elo, new_elo, elo_change, opponent_elo, result)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      uuidv4(),
      blackPlayerId,
      gameId,
      blackElo,
      blackNewElo,
      blackNewElo - blackElo,
      whiteElo,
      blackResultType
    );

    return {
      white: {
        player_id: whitePlayerId,
        old_elo: whiteElo,
        new_elo: whiteNewElo,
        opponent_elo: blackElo,
        result: whiteActual
      },
      black: {
        player_id: blackPlayerId,
        old_elo: blackElo,
        new_elo: blackNewElo,
        opponent_elo: whiteElo,
        result: blackActual
      }
    };
  }

  // Get ELO history for a user
  getEloHistory(userId: string, limit: number = 20): any[] {
    return this.db.prepare(`
      SELECT * FROM elo_history
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `).all(userId, limit);
  }

  // Get leaderboard
  getLeaderboard(limit: number = 100, offset: number = 0): any[] {
    return this.db.prepare(`
      SELECT id, username, elo_rating, games_played, wins, losses, draws
      FROM users
      WHERE games_played > 0
      ORDER BY elo_rating DESC
      LIMIT ? OFFSET ?
    `).all(limit, offset);
  }
}

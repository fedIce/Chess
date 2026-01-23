import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './database';
import { User, UserPublic, AuthTokens, TokenPayload, RegisterData, LoginData } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
const JWT_ACCESS_EXPIRY = process.env.JWT_ACCESS_EXPIRY || '15m';
const JWT_REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';
const SALT_ROUNDS = 10;

export class AuthService {
  private db = getDatabase();

  // Convert User to UserPublic (remove sensitive data)
  private toPublicUser(user: User): UserPublic {
    const { password_hash, ...publicUser } = user;
    return publicUser as UserPublic;
  }

  // Generate JWT tokens
  private generateTokens(userId: string, username: string): { accessToken: string; refreshToken: string } {
    const accessToken = jwt.sign(
      { user_id: userId, username, type: 'access' } as TokenPayload,
      JWT_SECRET,
      { expiresIn: JWT_ACCESS_EXPIRY }
    );

    const refreshToken = jwt.sign(
      { user_id: userId, username, type: 'refresh' } as TokenPayload,
      JWT_SECRET,
      { expiresIn: JWT_REFRESH_EXPIRY }
    );

    return { accessToken, refreshToken };
  }

  // Store refresh token in database
  private storeRefreshToken(userId: string, token: string): void {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    this.db.prepare(`
      INSERT INTO refresh_tokens (id, user_id, token, expires_at)
      VALUES (?, ?, ?, ?)
    `).run(uuidv4(), userId, token, expiresAt.toISOString());
  }

  // Register a new user
  async register(data: RegisterData): Promise<AuthTokens> {
    const { username, password, email, guest_id } = data;

    // Validate username
    if (!username || username.length < 3 || username.length > 20) {
      throw new Error('Username must be between 3 and 20 characters');
    }

    // Validate password
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }

    // Check if username already exists
    const existingUser = this.db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existingUser) {
      throw new Error('Username already taken');
    }

    // Check if email already exists
    if (email) {
      const existingEmail = this.db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existingEmail) {
        throw new Error('Email already registered');
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Create user
    const userId = uuidv4();
    const now = new Date().toISOString();

    this.db.prepare(`
      INSERT INTO users (id, username, email, password_hash, guest_migrated_from, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(userId, username, email || null, passwordHash, guest_id || null, now, now);

    // Get created user
    const user = this.db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as User;

    // Generate tokens
    const { accessToken, refreshToken } = this.generateTokens(userId, username);

    // Store refresh token
    this.storeRefreshToken(userId, refreshToken);

    // Set online status
    this.db.prepare(`
      INSERT OR REPLACE INTO online_presence (user_id, status, last_seen)
      VALUES (?, 'online', datetime('now'))
    `).run(userId);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: this.toPublicUser(user)
    };
  }

  // Login existing user
  async login(data: LoginData): Promise<AuthTokens> {
    const { username, password } = data;

    // Get user
    const user = this.db.prepare('SELECT * FROM users WHERE username = ?').get(username) as User | undefined;

    if (!user) {
      throw new Error('Invalid username or password');
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      throw new Error('Invalid username or password');
    }

    // Generate tokens
    const { accessToken, refreshToken } = this.generateTokens(user.id, user.username);

    // Store refresh token
    this.storeRefreshToken(user.id, refreshToken);

    // Update online status
    this.db.prepare(`
      INSERT OR REPLACE INTO online_presence (user_id, status, last_seen)
      VALUES (?, 'online', datetime('now'))
    `).run(user.id);

    // Update last login
    this.db.prepare('UPDATE users SET updated_at = datetime(\'now\') WHERE id = ?').run(user.id);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: this.toPublicUser(user)
    };
  }

  // Refresh access token
  async refreshAccessToken(refreshToken: string): Promise<{ access_token: string }> {
    try {
      // Verify refresh token
      const payload = jwt.verify(refreshToken, JWT_SECRET) as TokenPayload;

      if (payload.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      // Check if refresh token exists in database
      const tokenRecord = this.db.prepare('SELECT * FROM refresh_tokens WHERE token = ?').get(refreshToken);

      if (!tokenRecord) {
        throw new Error('Invalid refresh token');
      }

      // Generate new access token
      const accessToken = jwt.sign(
        { user_id: payload.user_id, username: payload.username, type: 'access' } as TokenPayload,
        JWT_SECRET,
        { expiresIn: JWT_ACCESS_EXPIRY }
      );

      return { access_token: accessToken };
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }
  }

  // Logout user (invalidate refresh token)
  logout(refreshToken: string): void {
    this.db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(refreshToken);
  }

  // Verify access token
  verifyAccessToken(token: string): TokenPayload {
    try {
      const payload = jwt.verify(token, JWT_SECRET) as TokenPayload;

      if (payload.type !== 'access') {
        throw new Error('Invalid token type');
      }

      return payload;
    } catch (error) {
      throw new Error('Invalid or expired access token');
    }
  }

  // Get user by ID
  getUserById(userId: string): UserPublic | null {
    const user = this.db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as User | undefined;
    return user ? this.toPublicUser(user) : null;
  }

  // Get user by username
  getUserByUsername(username: string): UserPublic | null {
    const user = this.db.prepare('SELECT * FROM users WHERE username = ?').get(username) as User | undefined;
    return user ? this.toPublicUser(user) : null;
  }

  // Update user stats after game
  updateUserStats(userId: string, result: 'win' | 'loss' | 'draw'): void {
    const updateField = result === 'win' ? 'wins' : result === 'loss' ? 'losses' : 'draws';

    this.db.prepare(`
      UPDATE users
      SET games_played = games_played + 1,
          ${updateField} = ${updateField} + 1,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(userId);
  }
}

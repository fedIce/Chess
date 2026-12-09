import express from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import { getDatabase } from './services/database';
import authRoutes from './routes/auth';
import gameRoutes from './routes/games';
import presenceRoutes, { internalRouter as internalRoutes } from './routes/presence';
import socialRoutes from './routes/social';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',');

// Middleware
app.use(cors({
  origin: ALLOWED_ORIGINS,
  credentials: true
}));
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// Initialize database connection
getDatabase();

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'chess-auth-service',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/presence', presenceRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/internal', internalRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════╗
║   Chess Authentication Service                ║
║   Running on http://localhost:${PORT}         ║
╚═══════════════════════════════════════════════╝
  `);
  console.log('Endpoints:');
  console.log('  GET  /health');
  console.log('  POST /api/auth/register');
  console.log('  POST /api/auth/login');
  console.log('  POST /api/auth/refresh');
  console.log('  POST /api/auth/logout');
  console.log('  GET  /api/auth/me');
  console.log('  GET  /api/auth/leaderboard');
  console.log('  POST /api/games/complete');
  console.log('  GET  /api/games/history/:userId');
  console.log('  POST /api/presence/connect (internal)');
  console.log('  POST /api/presence/disconnect (internal)');
  console.log('  POST /api/presence/game-start (internal)');
  console.log('  POST /api/presence/game-end (internal)');
  console.log('  GET  /api/presence/status/:userId');
  console.log('  GET  /api/presence/batch');
  console.log('  GET  /api/social/users/search');
  console.log('  GET  /api/social/users/:userId');
  console.log('  GET  /api/social/friends');
  console.log('  GET  /api/social/friends/pending');
  console.log('  GET  /api/social/friends/sent');
  console.log('  POST /api/social/friends/request');
  console.log('  POST /api/social/friends/accept/:id');
  console.log('  POST /api/social/friends/reject/:id');
  console.log('  DEL  /api/social/friends/:friendId');
  console.log('  GET  /api/social/invitations/pending');
  console.log('  POST /api/social/invitations/send');
  console.log('  POST /api/social/invitations/accept/:id');
  console.log('  POST /api/social/invitations/decline/:id');
  console.log('');
});

export default app;

import express from 'express';
import cors from 'cors';
import pg from 'pg';
import {
  ROLES,
  signToken,
  verifyToken,
  verifyPassword,
  extractBearerToken
} from './auth.js';

const { Pool } = pg;

export function createApp({ pool, jwtSecret, jwtExpiresIn = '8h' }) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'auth-service' });
  });

  app.get('/api/auth/roles', (_req, res) => {
    res.json({
      roles: [
        { name: 'ADMIN', description: 'Full access to profile, CV, projects, links, notifications, and reports.' },
        { name: 'VIEWER', description: 'Read-only access to review reports and notification logs.' }
      ]
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body || {};
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
      }

      const result = await pool.query(
        'SELECT id, email, password_hash, full_name, role FROM users WHERE LOWER(email) = LOWER($1)',
        [String(email).trim()]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      const user = result.rows[0];
      const valid = await verifyPassword(String(password), user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      const token = signToken(user, jwtSecret, jwtExpiresIn);
      return res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role
        }
      });
    } catch (err) {
      console.error('[auth-service] login error:', err.message);
      return res.status(500).json({ error: 'Authentication service error.' });
    }
  });

  app.get('/api/auth/verify', (req, res) => {
    const token = extractBearerToken(req.headers.authorization || '');
    if (!token) {
      return res.status(401).json({ error: 'Missing bearer token.' });
    }
    try {
      const payload = verifyToken(token, jwtSecret);
      if (!ROLES.includes(payload.role)) {
        return res.status(403).json({ error: 'Unknown role.' });
      }
      return res.json({
        valid: true,
        user: {
          id: payload.sub,
          email: payload.email,
          full_name: payload.full_name,
          role: payload.role
        }
      });
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  const port = Number(process.env.PORT || 4001);
  const jwtSecret = process.env.JWT_SECRET || 'dev-secret-change-me';
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '8h';
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://linkhub:linkhub_dev_password@localhost:5432/linkhub'
  });

  const app = createApp({ pool, jwtSecret, jwtExpiresIn });
  app.listen(port, () => {
    console.log(`[auth-service] listening on port ${port}`);
  });
}

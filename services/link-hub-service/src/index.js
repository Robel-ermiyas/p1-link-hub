import express from 'express';
import cors from 'cors';
import pg from 'pg';
import { createClient } from 'redis';
import { validateLinkPayload, buildClickEvent } from './links.js';

const { Pool } = pg;

export function createAuthMiddleware(authServiceUrl, allowedRoles = ['ADMIN']) {
  return async (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    try {
      const response = await fetch(`${authServiceUrl}/api/auth/verify`, {
        headers: { Authorization: authHeader }
      });
      if (!response.ok) return res.status(401).json({ error: 'Invalid or expired token.' });
      const data = await response.json();
      if (!allowedRoles.includes(data.user.role)) {
        return res.status(403).json({ error: 'Insufficient role permissions.' });
      }
      req.user = data.user;
      return next();
    } catch (err) {
      console.error('[link-hub-service] auth check failed:', err.message);
      return res.status(503).json({ error: 'Auth service unavailable.' });
    }
  };
}

export function createApp({ pool, authServiceUrl, publisher }) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const requireAdmin = createAuthMiddleware(authServiceUrl, ['ADMIN']);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'link-hub-service' });
  });

  app.get('/api/links', async (req, res) => {
    const includeHidden = req.query.includeHidden === 'true';
    try {
      if (includeHidden) {
        const authHeader = req.headers.authorization || '';
        const authRes = authHeader
          ? await fetch(`${authServiceUrl}/api/auth/verify`, { headers: { Authorization: authHeader } })
          : null;
        if (!authRes || !authRes.ok) {
          return res.status(401).json({ error: 'Admin authentication required to view hidden links.' });
        }
        const { user } = await authRes.json();
        if (!['ADMIN', 'VIEWER'].includes(user.role)) {
          return res.status(403).json({ error: 'Forbidden.' });
        }
        const all = await pool.query('SELECT * FROM links ORDER BY sort_order ASC, created_at ASC');
        return res.json(all.rows);
      }

      const visible = await pool.query(
        'SELECT * FROM links WHERE is_visible = TRUE ORDER BY sort_order ASC, created_at ASC'
      );
      return res.json(visible.rows);
    } catch (err) {
      console.error('[link-hub-service] GET links error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.post('/api/links', requireAdmin, async (req, res) => {
    const errors = validateLinkPayload(req.body);
    if (errors.length > 0) return res.status(400).json({ errors });

    try {
      const {
        title,
        url,
        category = 'profile',
        description = '',
        icon_key = 'link',
        is_visible = true
      } = req.body;

      const maxOrder = await pool.query('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM links');
      const nextOrder = Number(maxOrder.rows[0].max_order) + 1;

      const result = await pool.query(
        `INSERT INTO links (title, url, category, description, icon_key, is_visible, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [title.trim(), url.trim(), category.trim(), description.trim(), icon_key.trim(), Boolean(is_visible), nextOrder]
      );
      return res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('[link-hub-service] POST link error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.put('/api/links/:id', requireAdmin, async (req, res) => {
    try {
      const existing = await pool.query('SELECT * FROM links WHERE id = $1', [req.params.id]);
      if (existing.rows.length === 0) return res.status(404).json({ error: 'Link not found.' });
      const current = existing.rows[0];

      const title = req.body.title ?? current.title;
      const url = req.body.url ?? current.url;
      const errors = validateLinkPayload({ title, url });
      if (errors.length > 0) return res.status(400).json({ errors });

      const result = await pool.query(
        `UPDATE links
         SET title = $1, url = $2, category = $3, description = $4,
             icon_key = $5, is_visible = $6, updated_at = NOW()
         WHERE id = $7
         RETURNING *`,
        [
          title.trim(),
          url.trim(),
          (req.body.category ?? current.category).trim(),
          (req.body.description ?? current.description ?? '').trim(),
          (req.body.icon_key ?? current.icon_key).trim(),
          req.body.is_visible ?? current.is_visible,
          req.params.id
        ]
      );
      return res.json(result.rows[0]);
    } catch (err) {
      console.error('[link-hub-service] PUT link error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.patch('/api/links/reorder', requireAdmin, async (req, res) => {
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({ error: 'orderedIds array is required.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < orderedIds.length; i += 1) {
        await client.query(
          'UPDATE links SET sort_order = $1, updated_at = NOW() WHERE id = $2',
          [i + 1, orderedIds[i]]
        );
      }
      await client.query('COMMIT');
      const updated = await pool.query('SELECT * FROM links ORDER BY sort_order ASC, created_at ASC');
      return res.json(updated.rows);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('[link-hub-service] reorder error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    } finally {
      client.release();
    }
  });

  app.delete('/api/links/:id', requireAdmin, async (req, res) => {
    try {
      const result = await pool.query('DELETE FROM links WHERE id = $1 RETURNING id', [req.params.id]);
      if (result.rows.length === 0) return res.status(404).json({ error: 'Link not found.' });
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      console.error('[link-hub-service] DELETE link error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.post('/api/links/:id/click', async (req, res) => {
    try {
      const updated = await pool.query(
        'UPDATE links SET click_count = click_count + 1, updated_at = NOW() WHERE id = $1 RETURNING *',
        [req.params.id]
      );
      if (updated.rows.length === 0) return res.status(404).json({ error: 'Link not found.' });
      const link = updated.rows[0];

      const event = buildClickEvent({
        link,
        country: req.body?.country || req.headers['x-geo-country'] || 'Ethiopia',
        device: req.body?.device || 'desktop',
        referrer: req.body?.referrer || req.headers.referer || 'direct'
      });

      if (publisher?.isReady) {
        await publisher.publish('link.clicked', JSON.stringify(event));
      }

      return res.json({ recorded: true, click_count: link.click_count, event });
    } catch (err) {
      console.error('[link-hub-service] click error:', err.message);
      return res.status(500).json({ error: 'Failed to record click.' });
    }
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  const port = Number(process.env.PORT || 4003);
  const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://linkhub:linkhub_dev_password@localhost:5432/linkhub'
  });

  const publisher = createClient({ url: redisUrl });
  publisher.on('error', (err) => console.error('[link-hub-service] Redis error:', err.message));
  await publisher.connect();

  const app = createApp({ pool, authServiceUrl, publisher });
  app.listen(port, () => {
    console.log(`[link-hub-service] listening on port ${port}`);
  });
}

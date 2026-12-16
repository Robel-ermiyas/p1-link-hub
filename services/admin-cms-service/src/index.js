import express from 'express';
import cors from 'cors';
import pg from 'pg';
import {
  validateProfilePayload,
  validateCvEntryPayload,
  validateProjectPayload,
  normalizeTechStack
} from './validators.js';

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
      if (!response.ok) {
        return res.status(401).json({ error: 'Invalid or expired token.' });
      }
      const data = await response.json();
      if (!allowedRoles.includes(data.user.role)) {
        return res.status(403).json({ error: `Requires role: ${allowedRoles.join(' or ')}.` });
      }
      req.user = data.user;
      return next();
    } catch (err) {
      console.error('[admin-cms-service] auth check failed:', err.message);
      return res.status(503).json({ error: 'Auth service unavailable.' });
    }
  };
}

export function createApp({ pool, authServiceUrl }) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  const requireAdmin = createAuthMiddleware(authServiceUrl, ['ADMIN']);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'admin-cms-service' });
  });

  // --- Profile & Appearance Settings ---
  app.get('/api/cms/profile', async (_req, res) => {
    try {
      const result = await pool.query('SELECT * FROM profile WHERE id = 1');
      if (result.rows.length === 0) return res.status(404).json({ error: 'Profile not found.' });
      return res.json(result.rows[0]);
    } catch (err) {
      console.error('[admin-cms-service] GET profile error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.put('/api/cms/profile', requireAdmin, async (req, res) => {
    try {
      const existing = await pool.query('SELECT * FROM profile WHERE id = 1');
      const cur = existing.rows[0] || {};
      const merged = {
        full_name: req.body.full_name ?? cur.full_name ?? '',
        headline: req.body.headline ?? cur.headline ?? '',
        tagline: req.body.tagline ?? cur.tagline ?? '',
        bio: req.body.bio ?? cur.bio ?? 'Software engineer.',
        location: req.body.location ?? cur.location ?? 'Addis Ababa, Ethiopia',
        email_public: req.body.email_public ?? cur.email_public ?? 'hello@example.dev',
        availability_status: req.body.availability_status ?? cur.availability_status ?? '',
        cv_url: req.body.cv_url ?? cur.cv_url ?? '#experience',
        avatar_url: req.body.avatar_url === undefined ? (cur.avatar_url ?? null) : (req.body.avatar_url || null),
        show_tech_sphere: req.body.show_tech_sphere === undefined ? (cur.show_tech_sphere ?? true) : Boolean(req.body.show_tech_sphere),
        show_globe: req.body.show_globe === undefined ? (cur.show_globe ?? true) : Boolean(req.body.show_globe)
      };

      const errors = validateProfilePayload(merged);
      if (errors.length > 0) return res.status(400).json({ errors });

      const result = await pool.query(
        `UPDATE profile
         SET full_name = $1, headline = $2, tagline = $3, bio = $4,
             location = $5, email_public = $6, availability_status = $7,
             cv_url = $8, avatar_url = $9, show_tech_sphere = $10, show_globe = $11,
             updated_at = NOW()
         WHERE id = 1
         RETURNING *`,
        [
          String(merged.full_name).trim(),
          String(merged.headline).trim(),
          String(merged.tagline).trim(),
          String(merged.bio).trim(),
          String(merged.location).trim(),
          String(merged.email_public).trim(),
          String(merged.availability_status).trim(),
          String(merged.cv_url).trim(),
          merged.avatar_url,
          merged.show_tech_sphere,
          merged.show_globe
        ]
      );
      return res.json(result.rows[0]);
    } catch (err) {
      console.error('[admin-cms-service] PUT profile error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  // --- CV / Experience Entries ---
  app.get('/api/cms/cv', async (req, res) => {
    try {
      const { category, includeHidden } = req.query;
      const showAll = includeHidden === 'true';
      const conditions = [];
      const params = [];
      if (!showAll) conditions.push('is_visible = TRUE');
      if (category) {
        params.push(category);
        conditions.push(`category = $${params.length}`);
      }
      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const result = await pool.query(
        `SELECT * FROM cv_entries ${where} ORDER BY sort_order ASC, created_at ASC`,
        params
      );
      return res.json(result.rows);
    } catch (err) {
      console.error('[admin-cms-service] GET cv error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.post('/api/cms/cv', requireAdmin, async (req, res) => {
    const errors = validateCvEntryPayload(req.body);
    if (errors.length > 0) return res.status(400).json({ errors });

    try {
      const maxOrder = await pool.query('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM cv_entries');
      const nextOrder = Number(maxOrder.rows[0].max_order) + 1;
      const { category, title, organization, period, summary, highlight_metric = null, is_visible = true } = req.body;
      const result = await pool.query(
        `INSERT INTO cv_entries (category, title, organization, period, summary, highlight_metric, is_visible, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [category, title.trim(), organization.trim(), period.trim(), summary.trim(), highlight_metric, Boolean(is_visible), nextOrder]
      );
      return res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('[admin-cms-service] POST cv error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.patch('/api/cms/cv/reorder', requireAdmin, async (req, res) => {
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({ error: 'orderedIds array is required.' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < orderedIds.length; i += 1) {
        await client.query('UPDATE cv_entries SET sort_order = $1 WHERE id = $2', [i + 1, orderedIds[i]]);
      }
      await client.query('COMMIT');
      const updated = await pool.query('SELECT * FROM cv_entries ORDER BY sort_order ASC, created_at ASC');
      return res.json(updated.rows);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('[admin-cms-service] reorder cv error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    } finally {
      client.release();
    }
  });

  app.put('/api/cms/cv/:id', requireAdmin, async (req, res) => {
    try {
      const existing = await pool.query('SELECT * FROM cv_entries WHERE id = $1', [req.params.id]);
      if (existing.rows.length === 0) return res.status(404).json({ error: 'CV entry not found.' });
      const cur = existing.rows[0];
      const merged = {
        category: req.body.category ?? cur.category,
        title: req.body.title ?? cur.title,
        organization: req.body.organization ?? cur.organization,
        period: req.body.period ?? cur.period,
        summary: req.body.summary ?? cur.summary,
        highlight_metric: req.body.highlight_metric === undefined ? cur.highlight_metric : (req.body.highlight_metric || null),
        is_visible: req.body.is_visible === undefined ? cur.is_visible : Boolean(req.body.is_visible)
      };
      const errors = validateCvEntryPayload(merged);
      if (errors.length > 0) return res.status(400).json({ errors });

      const result = await pool.query(
        `UPDATE cv_entries
         SET category = $1, title = $2, organization = $3, period = $4,
             summary = $5, highlight_metric = $6, is_visible = $7
         WHERE id = $8
         RETURNING *`,
        [
          merged.category,
          String(merged.title).trim(),
          String(merged.organization).trim(),
          String(merged.period).trim(),
          String(merged.summary).trim(),
          merged.highlight_metric,
          merged.is_visible,
          req.params.id
        ]
      );
      return res.json(result.rows[0]);
    } catch (err) {
      console.error('[admin-cms-service] PUT cv error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.delete('/api/cms/cv/:id', requireAdmin, async (req, res) => {
    try {
      const result = await pool.query('DELETE FROM cv_entries WHERE id = $1 RETURNING id', [req.params.id]);
      if (result.rows.length === 0) return res.status(404).json({ error: 'CV entry not found.' });
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      console.error('[admin-cms-service] DELETE cv error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  // --- Projects ---
  app.get('/api/cms/projects', async (req, res) => {
    try {
      const showAll = req.query.includeHidden === 'true';
      const result = showAll
        ? await pool.query('SELECT * FROM projects ORDER BY sort_order ASC, created_at ASC')
        : await pool.query('SELECT * FROM projects WHERE is_visible = TRUE ORDER BY sort_order ASC, created_at ASC');
      return res.json(result.rows);
    } catch (err) {
      console.error('[admin-cms-service] GET projects error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.post('/api/cms/projects', requireAdmin, async (req, res) => {
    const errors = validateProjectPayload(req.body);
    if (errors.length > 0) return res.status(400).json({ errors });

    try {
      const maxOrder = await pool.query('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM projects');
      const nextOrder = Number(maxOrder.rows[0].max_order) + 1;
      const {
        title,
        role_label = 'Engineering',
        summary,
        architecture_note = 'Component-based service',
        tech_stack = [],
        repo_url = null,
        live_url = null,
        featured = false,
        is_visible = true
      } = req.body;

      const result = await pool.query(
        `INSERT INTO projects (title, role_label, summary, architecture_note, tech_stack, repo_url, live_url, featured, is_visible, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          title.trim(),
          role_label.trim(),
          summary.trim(),
          architecture_note.trim(),
          normalizeTechStack(tech_stack),
          repo_url || null,
          live_url || null,
          Boolean(featured),
          Boolean(is_visible),
          nextOrder
        ]
      );
      return res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('[admin-cms-service] POST project error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.patch('/api/cms/projects/reorder', requireAdmin, async (req, res) => {
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({ error: 'orderedIds array is required.' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < orderedIds.length; i += 1) {
        await client.query('UPDATE projects SET sort_order = $1 WHERE id = $2', [i + 1, orderedIds[i]]);
      }
      await client.query('COMMIT');
      const updated = await pool.query('SELECT * FROM projects ORDER BY sort_order ASC, created_at ASC');
      return res.json(updated.rows);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('[admin-cms-service] reorder projects error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    } finally {
      client.release();
    }
  });

  app.put('/api/cms/projects/:id', requireAdmin, async (req, res) => {
    try {
      const existing = await pool.query('SELECT * FROM projects WHERE id = $1', [req.params.id]);
      if (existing.rows.length === 0) return res.status(404).json({ error: 'Project not found.' });
      const cur = existing.rows[0];
      const merged = {
        title: req.body.title ?? cur.title,
        role_label: req.body.role_label ?? cur.role_label,
        summary: req.body.summary ?? cur.summary,
        architecture_note: req.body.architecture_note ?? cur.architecture_note,
        tech_stack: req.body.tech_stack === undefined ? cur.tech_stack : normalizeTechStack(req.body.tech_stack),
        repo_url: req.body.repo_url === undefined ? cur.repo_url : (req.body.repo_url || null),
        live_url: req.body.live_url === undefined ? cur.live_url : (req.body.live_url || null),
        featured: req.body.featured === undefined ? cur.featured : Boolean(req.body.featured),
        is_visible: req.body.is_visible === undefined ? cur.is_visible : Boolean(req.body.is_visible)
      };
      const errors = validateProjectPayload(merged);
      if (errors.length > 0) return res.status(400).json({ errors });

      const result = await pool.query(
        `UPDATE projects
         SET title = $1, role_label = $2, summary = $3, architecture_note = $4,
             tech_stack = $5, repo_url = $6, live_url = $7, featured = $8, is_visible = $9
         WHERE id = $10
         RETURNING *`,
        [
          String(merged.title).trim(),
          String(merged.role_label).trim(),
          String(merged.summary).trim(),
          String(merged.architecture_note).trim(),
          merged.tech_stack,
          merged.repo_url,
          merged.live_url,
          merged.featured,
          merged.is_visible,
          req.params.id
        ]
      );
      return res.json(result.rows[0]);
    } catch (err) {
      console.error('[admin-cms-service] PUT project error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.delete('/api/cms/projects/:id', requireAdmin, async (req, res) => {
    try {
      const result = await pool.query('DELETE FROM projects WHERE id = $1 RETURNING id', [req.params.id]);
      if (result.rows.length === 0) return res.status(404).json({ error: 'Project not found.' });
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      console.error('[admin-cms-service] DELETE project error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  const port = Number(process.env.PORT || 4002);
  const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://linkhub:linkhub_dev_password@localhost:5432/linkhub'
  });

  const app = createApp({ pool, authServiceUrl });
  app.listen(port, () => {
    console.log(`[admin-cms-service] listening on port ${port}`);
  });
}

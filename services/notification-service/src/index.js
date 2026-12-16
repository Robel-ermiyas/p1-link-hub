import express from 'express';
import cors from 'cors';
import pg from 'pg';
import nodemailer from 'nodemailer';
import { createClient } from 'redis';
import { validateContactPayload, formatContactEmail } from './notifier.js';

const { Pool } = pg;

export function createAuthMiddleware(authServiceUrl, allowedRoles = ['ADMIN', 'VIEWER']) {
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
        return res.status(403).json({ error: 'Forbidden.' });
      }
      req.user = data.user;
      return next();
    } catch (err) {
      console.error('[notification-service] auth check failed:', err.message);
      return res.status(503).json({ error: 'Auth service unavailable.' });
    }
  };
}

export async function processContactEvent({ event, pool, transporter, smtpFrom, ownerEmail }) {
  const mail = formatContactEmail(event, ownerEmail);
  let deliveryStatus = 'sent';

  try {
    if (transporter) {
      await transporter.sendMail({
        from: smtpFrom,
        to: mail.to,
        subject: mail.subject,
        text: mail.text
      });
    }
  } catch (err) {
    console.error('[notification-service] SMTP delivery failed:', err.message);
    deliveryStatus = 'failed';
  }

  await pool.query(
    `INSERT INTO notifications (event_type, channel, recipient, subject, body, delivery_status)
     VALUES ($1, 'email', $2, $3, $4, $5),
            ($1, 'in_app', $2, $3, $4, 'sent')`,
    ['contact.submitted', mail.to, mail.subject, mail.text, deliveryStatus]
  );

  await pool.query(
    `UPDATE contact_messages SET status = 'notified' WHERE id = $1`,
    [event.message_id]
  );

  return { deliveryStatus, recipient: mail.to, subject: mail.subject };
}

export function createApp({ pool, authServiceUrl, publisher }) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const requireViewerOrAdmin = createAuthMiddleware(authServiceUrl, ['ADMIN', 'VIEWER']);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'notification-service' });
  });

  app.post('/api/contact', async (req, res) => {
    const errors = validateContactPayload(req.body);
    if (errors.length > 0) return res.status(400).json({ errors });

    try {
      const { sender_name, sender_email, subject, message } = req.body;
      const inserted = await pool.query(
        `INSERT INTO contact_messages (sender_name, sender_email, subject, message, status)
         VALUES ($1, $2, $3, $4, 'received')
         RETURNING *`,
        [sender_name.trim(), sender_email.trim(), subject.trim(), message.trim()]
      );
      const row = inserted.rows[0];

      const event = {
        message_id: row.id,
        sender_name: row.sender_name,
        sender_email: row.sender_email,
        subject: row.subject,
        message: row.message,
        submitted_at: new Date().toISOString()
      };

      if (publisher?.isReady) {
        await publisher.publish('contact.submitted', JSON.stringify(event));
      }

      return res.status(201).json({
        received: true,
        id: row.id,
        event_published: Boolean(publisher?.isReady)
      });
    } catch (err) {
      console.error('[notification-service] POST contact error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.get('/api/notifications', requireViewerOrAdmin, async (_req, res) => {
    try {
      const result = await pool.query(
        'SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50'
      );
      return res.json(result.rows);
    } catch (err) {
      console.error('[notification-service] GET notifications error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  app.get('/api/contact/messages', requireViewerOrAdmin, async (_req, res) => {
    try {
      const result = await pool.query(
        'SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 50'
      );
      return res.json(result.rows);
    } catch (err) {
      console.error('[notification-service] GET messages error:', err.message);
      return res.status(500).json({ error: 'Database error.' });
    }
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  const port = Number(process.env.PORT || 4004);
  const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const smtpHost = process.env.SMTP_HOST || 'localhost';
  const smtpPort = Number(process.env.SMTP_PORT || 1025);
  const smtpFrom = process.env.SMTP_FROM || 'noreply@linkhub.local';
  const ownerEmail = process.env.OWNER_NOTIFY_EMAIL || 'owner@example.dev';

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://linkhub:linkhub_dev_password@localhost:5432/linkhub'
  });

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: false
  });

  const publisher = createClient({ url: redisUrl });
  const subscriber = createClient({ url: redisUrl });
  publisher.on('error', (err) => console.error('[notification-service] Redis pub error:', err.message));
  subscriber.on('error', (err) => console.error('[notification-service] Redis sub error:', err.message));

  await publisher.connect();
  await subscriber.connect();

  await subscriber.subscribe('contact.submitted', async (raw) => {
    try {
      const event = JSON.parse(raw);
      await processContactEvent({ event, pool, transporter, smtpFrom, ownerEmail });
    } catch (err) {
      console.error('[notification-service] event handling error:', err.message);
    }
  });

  const app = createApp({ pool, authServiceUrl, publisher });
  app.listen(port, () => {
    console.log(`[notification-service] listening on port ${port}`);
  });
}

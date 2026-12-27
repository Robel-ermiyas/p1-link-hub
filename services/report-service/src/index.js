import express from 'express';
import cors from 'cors';
import pg from 'pg';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { createClient } from 'redis';
import { buildFilterClause, aggregateEvents } from './reports.js';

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
      console.error('[report-service] auth check failed:', err.message);
      return res.status(503).json({ error: 'Auth service unavailable.' });
    }
  };
}

export async function fetchFilteredEvents(pool, query = {}) {
  const { whereSql, params } = buildFilterClause(query);
  const result = await pool.query(
    `SELECT id, link_id, link_title, country, device, referrer, clicked_at
     FROM link_click_events
     ${whereSql}
     ORDER BY clicked_at DESC`,
    params
  );
  return aggregateEvents(result.rows);
}

export function createApp({ pool, authServiceUrl }) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const requireViewerOrAdmin = createAuthMiddleware(authServiceUrl, ['ADMIN', 'VIEWER']);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'report-service' });
  });

  app.get('/api/reports/clicks', requireViewerOrAdmin, async (req, res) => {
    try {
      const summary = await fetchFilteredEvents(pool, req.query);
      return res.json(summary);
    } catch (err) {
      console.error('[report-service] GET report error:', err.message);
      return res.status(500).json({ error: 'Failed to generate report.' });
    }
  });

  app.get('/api/reports/clicks/export', requireViewerOrAdmin, async (req, res) => {
    const format = String(req.query.format || 'xlsx').toLowerCase();
    try {
      const summary = await fetchFilteredEvents(pool, req.query);

      if (format === 'xlsx') {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'P1 Link Hub Report Service';
        workbook.created = new Date();

        const sheet = workbook.addWorksheet('Link Click Events');
        sheet.columns = [
          { header: 'Link Title', key: 'link_title', width: 26 },
          { header: 'Country', key: 'country', width: 18 },
          { header: 'Device', key: 'device', width: 14 },
          { header: 'Referrer', key: 'referrer', width: 18 },
          { header: 'Clicked At', key: 'clicked_at', width: 26 }
        ];
        for (const ev of summary.events) {
          sheet.addRow({
            link_title: ev.link_title,
            country: ev.country,
            device: ev.device,
            referrer: ev.referrer,
            clicked_at: new Date(ev.clicked_at).toISOString()
          });
        }
        sheet.getRow(1).font = { bold: true };

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="link-click-report.xlsx"');
        await workbook.xlsx.write(res);
        return res.end();
      }

      if (format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="link-click-report.pdf"');

        const doc = new PDFDocument({ margin: 48 });
        doc.pipe(res);

        doc.fontSize(20).text('Link Hub — Click Analytics Report');
        doc.moveDown(0.3);
        doc.fontSize(10).fillColor('#555555').text(`Generated: ${new Date().toISOString()}  |  Total Clicks: ${summary.total_clicks}`);
        doc.moveDown(1);

        doc.fillColor('#111111').fontSize(13).text('Clicks by Link');
        doc.moveDown(0.3);
        summary.by_link.forEach((item) => {
          doc.fontSize(10).text(`• ${item.link_title}: ${item.clicks}`);
        });

        doc.moveDown(0.8);
        doc.fontSize(13).text('Clicks by Country');
        doc.moveDown(0.3);
        summary.by_country.forEach((item) => {
          doc.fontSize(10).text(`• ${item.country}: ${item.clicks}`);
        });

        doc.moveDown(0.8);
        doc.fontSize(13).text('Clicks by Device');
        doc.moveDown(0.3);
        summary.by_device.forEach((item) => {
          doc.fontSize(10).text(`• ${item.device}: ${item.clicks}`);
        });

        doc.moveDown(0.8);
        doc.fontSize(13).text('Recent Events');
        doc.moveDown(0.3);
        summary.events.slice(0, 20).forEach((ev) => {
          doc.fontSize(9).text(`${new Date(ev.clicked_at).toISOString().slice(0, 10)}  |  ${ev.link_title}  |  ${ev.country}  |  ${ev.device}  |  ${ev.referrer}`);
        });

        doc.end();
        return undefined;
      }

      if (format === 'csv') {
        const grouped = new Map();
        for (const ev of summary.events) {
          const day = new Date(ev.clicked_at).toISOString().slice(0, 10);
          const key = `${day}|${ev.link_title}|${ev.country}|${ev.device}|${ev.referrer}`;
          grouped.set(key, (grouped.get(key) || 0) + 1);
        }
        const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
        const lines = ['date,link_title,country,device,referrer,clicks'];
        for (const [key, clicks] of grouped.entries()) {
          const [date, linkTitle, country, device, referrer] = key.split('|');
          lines.push([date, esc(linkTitle), esc(country), device, esc(referrer), clicks].join(','));
        }
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="link-click-report.csv"');
        return res.send(`${lines.join('\n')}\n`);
      }

      return res.status(400).json({ error: 'Unsupported format. Use format=pdf, format=xlsx, or format=csv.' });
    } catch (err) {
      console.error('[report-service] export error:', err.message);
      return res.status(500).json({ error: 'Failed to export report.' });
    }
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  const port = Number(process.env.PORT || 4005);
  const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://linkhub:linkhub_dev_password@localhost:5432/linkhub'
  });

  const subscriber = createClient({ url: redisUrl });
  subscriber.on('error', (err) => console.error('[report-service] Redis sub error:', err.message));
  await subscriber.connect();

  await subscriber.subscribe('link.clicked', async (raw) => {
    try {
      const event = JSON.parse(raw);
      await pool.query(
        `INSERT INTO link_click_events (link_id, link_title, country, device, referrer, clicked_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          event.link_id || null,
          event.link_title || 'Unknown',
          event.country || 'Ethiopia',
          ['desktop', 'mobile', 'tablet'].includes(event.device) ? event.device : 'desktop',
          event.referrer || 'direct',
          event.clicked_at || new Date().toISOString()
        ]
      );
    } catch (err) {
      console.error('[report-service] event consume error:', err.message);
    }
  });

  const app = createApp({ pool, authServiceUrl });
  app.listen(port, () => {
    console.log(`[report-service] listening on port ${port}`);
  });
}

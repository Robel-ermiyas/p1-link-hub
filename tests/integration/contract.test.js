import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildClickEvent } from '../../services/link-hub-service/src/links.js';
import { aggregateEvents } from '../../services/report-service/src/reports.js';
import { formatContactEmail, validateContactPayload } from '../../services/notification-service/src/notifier.js';

const ROOT = path.resolve(process.cwd());

test('Contract test: OpenAPI and AsyncAPI specifications exist and declare all required contracts', () => {
  const openapi = fs.readFileSync(path.join(ROOT, 'contracts/openapi.yaml'), 'utf8');
  const asyncapi = fs.readFileSync(path.join(ROOT, 'contracts/asyncapi.yaml'), 'utf8');

  for (const endpoint of ['/api/auth/login', '/api/auth/verify', '/api/cms/profile', '/api/links', '/api/contact', '/api/reports/clicks/export']) {
    assert.ok(openapi.includes(endpoint), `OpenAPI missing ${endpoint}`);
  }
  for (const channel of ['link.clicked:', 'contact.submitted:']) {
    assert.ok(asyncapi.includes(channel), `AsyncAPI missing ${channel}`);
  }
});

test('Integration test: link-hub event output matches report-service aggregator input', () => {
  const events = [
    buildClickEvent({
      link: { id: '00000000-0000-0000-0000-000000000010', title: 'GitHub' },
      country: 'Ethiopia',
      device: 'desktop',
      referrer: 'link_hub_ui'
    }),
    buildClickEvent({
      link: { id: '00000000-0000-0000-0000-000000000010', title: 'GitHub' },
      country: 'Germany',
      device: 'mobile',
      referrer: 'direct'
    }),
    buildClickEvent({
      link: { id: '00000000-0000-0000-0000-000000000020', title: 'Portfolio Source' },
      country: 'Ethiopia',
      device: 'tablet',
      referrer: 'linkedin'
    })
  ];

  const report = aggregateEvents(events);
  assert.equal(report.total_clicks, 3);
  assert.equal(report.by_link[0].link_title, 'GitHub');
  assert.equal(report.by_link[0].clicks, 2);
  assert.equal(report.by_country[0].country, 'Ethiopia');
  assert.equal(report.by_country[0].clicks, 2);
  assert.equal(report.by_device.length, 3);
});

test('Integration test: contact submission validation flows cleanly into email formatter', () => {
  const payload = {
    sender_name: 'Hanna Bekele',
    sender_email: 'hanna@example.dev',
    subject: 'Architecture Review',
    message: 'Loved the clean component contracts!'
  };
  assert.deepEqual(validateContactPayload(payload), []);

  const mail = formatContactEmail(
    { ...payload, message_id: 'msg-1', submitted_at: new Date().toISOString() },
    'owner@example.dev'
  );
  assert.equal(mail.to, 'owner@example.dev');
  assert.match(mail.subject, /Architecture Review/);
  assert.match(mail.text, /Loved the clean component contracts/);
});

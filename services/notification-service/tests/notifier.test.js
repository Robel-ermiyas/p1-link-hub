import test from 'node:test';
import assert from 'node:assert/strict';
import { validateContactPayload, formatContactEmail } from '../src/notifier.js';

test('validateContactPayload validates required contact fields and email', () => {
  assert.deepEqual(
    validateContactPayload({
      sender_name: 'Hanna',
      sender_email: 'hanna@example.dev',
      subject: 'Project Inquiry',
      message: 'Would love to collaborate on a component demo.'
    }),
    []
  );
  assert.ok(validateContactPayload({ sender_name: '', sender_email: 'bad', subject: 'x', message: 'no' }).length === 4);
});

test('formatContactEmail creates clean SMTP payload', () => {
  const mail = formatContactEmail(
    {
      sender_name: 'Hanna',
      sender_email: 'hanna@example.dev',
      subject: 'Hello',
      message: 'Testing Mailpit delivery.',
      submitted_at: '2026-12-14T18:00:00Z'
    },
    'owner@example.dev'
  );
  assert.equal(mail.to, 'owner@example.dev');
  assert.equal(mail.subject, '[Link Hub Contact] Hello');
  assert.match(mail.text, /Hanna <hanna@example.dev>/);
});

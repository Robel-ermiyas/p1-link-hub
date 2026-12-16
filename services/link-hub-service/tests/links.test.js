import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLinkPayload, isValidUrl, buildClickEvent } from '../src/links.js';

test('isValidUrl allows http/https and rejects invalid schemes', () => {
  assert.equal(isValidUrl('https://github.com/example'), true);
  assert.equal(isValidUrl('http://localhost:3000'), true);
  assert.equal(isValidUrl('javascript:alert(1)'), false);
  assert.equal(isValidUrl('not-a-url'), false);
});

test('validateLinkPayload enforces title and valid URL', () => {
  assert.deepEqual(validateLinkPayload({ title: 'GitHub', url: 'https://github.com/example' }), []);
  assert.ok(validateLinkPayload({ title: 'A', url: 'ftp://bad' }).length === 2);
});

test('buildClickEvent produces AsyncAPI-compatible LinkClickedEvent payload', () => {
  const event = buildClickEvent({
    link: { id: 'uuid-1', title: 'GitHub' },
    country: 'Germany',
    device: 'invalid-device',
    referrer: 'linkedin'
  });
  assert.equal(event.link_id, 'uuid-1');
  assert.equal(event.link_title, 'GitHub');
  assert.equal(event.country, 'Germany');
  assert.equal(event.device, 'desktop');
  assert.equal(event.referrer, 'linkedin');
  assert.ok(Date.parse(event.clicked_at));
});

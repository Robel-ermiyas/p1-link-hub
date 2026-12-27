import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateProfilePayload,
  validateCvEntryPayload,
  validateProjectPayload,
  normalizeTechStack
} from '../src/validators.js';

test('validateProfilePayload accepts valid profile and flags missing fields', () => {
  assert.deepEqual(
    validateProfilePayload({
      full_name: 'Abel Tadesse',
      headline: 'Clean systems by design.',
      bio: 'Synthetic software architect bio for unit test.'
    }),
    []
  );
  assert.ok(validateProfilePayload({ full_name: '' }).length >= 2);
});

test('validateCvEntryPayload enforces allowed categories', () => {
  assert.deepEqual(
    validateCvEntryPayload({
      category: 'experience',
      title: 'Backend Engineer',
      organization: 'Zemen Lab',
      period: '2025',
      summary: 'Built REST APIs with OpenAPI contracts.'
    }),
    []
  );
  assert.ok(
    validateCvEntryPayload({
      category: 'invalid_type',
      title: 'Role',
      organization: 'Org',
      period: '2025',
      summary: 'Valid summary text.'
    }).length === 1
  );
});

test('validateProjectPayload and normalizeTechStack handle arrays and CSV', () => {
  assert.deepEqual(validateProjectPayload({ title: 'Link Hub', summary: 'Modular personal site.' }), []);
  assert.deepEqual(normalizeTechStack('Next.js, Docker , Redis'), ['Next.js', 'Docker', 'Redis']);
  assert.deepEqual(normalizeTechStack([' Node.js ', '', 'Postgres']), ['Node.js', 'Postgres']);
});

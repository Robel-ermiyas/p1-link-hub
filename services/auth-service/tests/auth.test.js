import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import {
  signToken,
  verifyToken,
  verifyPassword,
  extractBearerToken,
  isAllowedRole
} from '../src/auth.js';

const SECRET = 'unit-test-secret';

test('signToken and verifyToken preserve user identity and role', () => {
  const user = {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'admin@example.dev',
    full_name: 'Abel Tadesse',
    role: 'ADMIN'
  };
  const token = signToken(user, SECRET, '1h');
  const decoded = verifyToken(token, SECRET);

  assert.equal(decoded.sub, user.id);
  assert.equal(decoded.email, user.email);
  assert.equal(decoded.role, 'ADMIN');
});

test('verifyToken rejects invalid secret', () => {
  const token = signToken({ id: '1', email: 'a@b.com', full_name: 'A', role: 'VIEWER' }, SECRET);
  assert.throws(() => verifyToken(token, 'wrong-secret'));
});

test('verifyPassword validates bcrypt hashes accurately', async () => {
  const hash = await bcrypt.hash('Admin123!', 6);
  assert.equal(await verifyPassword('Admin123!', hash), true);
  assert.equal(await verifyPassword('WrongPass', hash), false);
});

test('extractBearerToken parses Authorization headers', () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('Basic xyz'), null);
  assert.equal(extractBearerToken(''), null);
});

test('isAllowedRole enforces RBAC roles', () => {
  assert.equal(isAllowedRole('ADMIN', ['ADMIN']), true);
  assert.equal(isAllowedRole('VIEWER', ['ADMIN']), false);
  assert.equal(isAllowedRole('VIEWER', ['ADMIN', 'VIEWER']), true);
});

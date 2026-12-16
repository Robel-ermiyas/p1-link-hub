import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export const ROLES = ['ADMIN', 'VIEWER'];

export function signToken(user, secret, expiresIn = '8h') {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role
    },
    secret,
    { expiresIn }
  );
}

export function verifyToken(token, secret) {
  return jwt.verify(token, secret);
}

export async function verifyPassword(plainText, hash) {
  if (!plainText || !hash) return false;
  return bcrypt.compare(plainText, hash);
}

export function extractBearerToken(authHeader = '') {
  if (!authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
}

export function isAllowedRole(userRole, requiredRoles = ROLES) {
  return requiredRoles.includes(userRole);
}

#!/usr/bin/env node
// Generates an ADMIN_PASSWORD_HASH (scrypt) and optional ADMIN_SESSION_SECRET.
// Usage: node scripts/hash-admin-password.mjs "YourStrongPassword"

import crypto from 'node:crypto';
import { hashAdminPassword } from '../lib/adminAuthCore.js';

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Usage: node scripts/hash-admin-password.mjs "<password-at-least-8-chars>"');
  process.exit(1);
}

console.log(`ADMIN_PASSWORD_HASH=${hashAdminPassword(password)}`);
console.log(`ADMIN_SESSION_SECRET=${crypto.randomBytes(32).toString('hex')}`);

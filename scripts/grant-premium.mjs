#!/usr/bin/env node
// Give a user Premium by hand (support, refunds, a payment the webhook could not match).
//   node scripts/grant-premium.mjs <email> <days|lifetime> [--remote]
// Without --remote it changes the local D1 database. --remote changes production: humans only.
// Days are added on top of any time the user has left; lifetime never expires.
import { spawnSync } from 'node:child_process';

const LIFETIME = Date.UTC(9999, 11, 31);
const [email, daysArg, ...rest] = process.argv.slice(2);
const remote = rest.includes('--remote');

if (!email || !daysArg || !/^[^@\s']+@[^@\s']+$/.test(email)) {
  console.error('usage: node scripts/grant-premium.mjs <email> <days|lifetime> [--remote]');
  process.exit(1);
}
const lifetime = daysArg === 'lifetime';
const days = Number(daysArg);
if (!lifetime && (!Number.isInteger(days) || days < 1 || days > 3650)) {
  console.error('days must be a whole number from 1 to 3650, or "lifetime"');
  process.exit(1);
}

const now = Date.now();
const expires = lifetime
  ? String(LIFETIME)
  : `CASE WHEN premium_expires_at >= ${LIFETIME} THEN ${LIFETIME} ELSE MIN(MAX(COALESCE(premium_expires_at, 0), ${now}) + ${days * 86_400_000}, ${LIFETIME}) END`;
const plan = lifetime ? 'premium_lifetime' : 'premium_manual';
const sql =
  `UPDATE users SET plan = CASE WHEN premium_expires_at >= ${LIFETIME} THEN plan ELSE '${plan}' END, premium_expires_at = ${expires} WHERE lower(email) = lower('${email}');` +
  ` SELECT email, plan, datetime(premium_expires_at / 1000, 'unixepoch') AS premium_until_utc FROM users WHERE lower(email) = lower('${email}');`;

const args = ['wrangler', 'd1', 'execute', 'chess-compass-db', remote ? '--remote' : '--local', '--command', sql];
console.log(`${remote ? 'REMOTE' : 'local'}: ${lifetime ? 'lifetime' : `${days} days`} for ${email}`);
const r = spawnSync('npx', args, { stdio: 'inherit' });
process.exit(r.status ?? 1);

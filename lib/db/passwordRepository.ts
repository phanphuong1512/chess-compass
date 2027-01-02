import type { D1DatabaseLike } from './d1';
import { hashKey, PASSWORD_ID_PREFIX } from '@/lib/auth/password';
import { isValidOAuthState as sameText, createOAuthState as randomHex, type AuthUser } from '@/lib/auth/session';

export const MAX_TRIES = 10;
export const LOCK_MS = 15 * 60_000;

/** Creates the account, or returns null when the email already has one, by password or by Google. */
export async function registerPassword(db: D1DatabaseLike, r: { email: string; key: string; name: string }, now = Date.now()): Promise<AuthUser | null> {
  if (await db.prepare('SELECT 1 AS x FROM users WHERE lower(email) = ?').bind(r.email).first()) return null;
  const user: AuthUser = { id: PASSWORD_ID_PREFIX + crypto.randomUUID(), email: r.email, name: r.name };
  const salt = randomHex();
  const hash = await hashKey(salt, r.key);
  try {
    await db.batch([
      db.prepare('INSERT INTO password_accounts (email, user_id, salt, hash, created_at) VALUES (?, ?, ?, ?, ?)').bind(r.email, user.id, salt, hash, now),
      db.prepare(`INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, '', ?, ?)`).bind(user.id, r.email, r.name, now, now),
    ]);
  } catch (err) {
    // Two requests at once: the primary key lets one through.
    if (/UNIQUE/i.test(String(err))) return null;
    throw err;
  }
  return user;
}

/** The user, 'wrong' for a bad email or password, 'locked' after MAX_TRIES misses in a row. */
export async function loginPassword(db: D1DatabaseLike, r: { email: string; key: string }, now = Date.now()): Promise<AuthUser | 'wrong' | 'locked'> {
  // The try is counted before the check, so guesses sent at the same time cannot slip past the limit.
  const row = await db
    .prepare(
      `UPDATE password_accounts SET tries = tries + 1, locked_until = CASE WHEN tries + 1 >= ${MAX_TRIES} THEN ?1 ELSE 0 END
       WHERE email = ?2 AND locked_until <= ?3 RETURNING user_id, salt, hash`
    )
    .bind(now + LOCK_MS, r.email, now)
    .first<{ user_id: string; salt: string; hash: string }>();
  if (!row) return (await db.prepare('SELECT 1 AS x FROM password_accounts WHERE email = ?').bind(r.email).first()) ? 'locked' : 'wrong';
  if (!sameText(await hashKey(row.salt, r.key), row.hash)) return 'wrong';
  await db.batch([
    db.prepare('UPDATE password_accounts SET tries = 0, locked_until = 0 WHERE user_id = ?').bind(row.user_id),
    db.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(now, row.user_id),
  ]);
  const user = await db.prepare('SELECT email, name FROM users WHERE id = ?').bind(row.user_id).first<{ email: string; name: string | null }>();
  return user ? { id: row.user_id, email: user.email, name: user.name || user.email.split('@')[0] } : 'wrong';
}

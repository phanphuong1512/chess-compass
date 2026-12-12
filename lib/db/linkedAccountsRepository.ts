import type { D1DatabaseLike } from './d1';
import { parseAccounts, type PlayerAccount } from '@/lib/chess/playerAccounts';

/**
 * The signed-in user's own Chess.com / Lichess accounts (Settings → Connections), stored per user
 * so they come back after signing out or on another device. Every query is scoped to one user.
 */

export async function listLinkedAccounts(db: D1DatabaseLike, userId: string): Promise<PlayerAccount[]> {
  const { results } = await db
    .prepare('SELECT platform, username FROM linked_accounts WHERE user_id = ? ORDER BY position, created_at')
    .bind(userId)
    .all<{ platform: string; username: string }>();
  return parseAccounts(results);
}

/**
 * Replaces the user's list with `raw` (validated: known platforms, valid usernames, no duplicates,
 * at most 10). Returns the list as stored.
 */
export async function replaceLinkedAccounts(
  db: D1DatabaseLike,
  userId: string,
  raw: unknown,
  now = Date.now()
): Promise<PlayerAccount[]> {
  const list = parseAccounts(raw);
  await db.batch([
    db.prepare('DELETE FROM linked_accounts WHERE user_id = ?').bind(userId),
    ...list.map((a, i) =>
      db
        .prepare(
          'INSERT INTO linked_accounts (user_id, platform, username, username_key, position, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .bind(userId, a.platform, a.username, a.username.toLowerCase(), i, now)
    ),
  ]);
  return list;
}

/** True once the user finished or skipped onboarding. A user with no row counts as onboarded. */
export async function isOnboarded(db: D1DatabaseLike, userId: string): Promise<boolean> {
  const row = await db
    .prepare('SELECT onboarded_at FROM users WHERE id = ?')
    .bind(userId)
    .first<{ onboarded_at: number | null }>();
  return !row || row.onboarded_at !== null;
}

export async function markOnboarded(db: D1DatabaseLike, userId: string, now = Date.now()): Promise<void> {
  await db
    .prepare('UPDATE users SET onboarded_at = ? WHERE id = ? AND onboarded_at IS NULL')
    .bind(now, userId)
    .run();
}

import type { D1DatabaseLike } from './d1';

/** A message from the owner to one account; title and body are shown as written. */
export interface UserNotice {
  id: number;
  title: string;
  body: string;
}

/** The oldest message this user has not closed yet. */
export async function getUnseenNotice(db: D1DatabaseLike, userId: string): Promise<UserNotice | null> {
  return db
    .prepare('SELECT id, title, body FROM user_notices WHERE user_id = ? AND seen_at IS NULL ORDER BY id LIMIT 1')
    .bind(userId)
    .first<UserNotice>();
}

export async function markNoticeSeen(db: D1DatabaseLike, userId: string, id: number, now = Date.now()): Promise<void> {
  await db.prepare('UPDATE user_notices SET seen_at = ? WHERE id = ? AND user_id = ? AND seen_at IS NULL').bind(now, id, userId).run();
}

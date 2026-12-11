import type { D1DatabaseLike } from './d1';
import { isFeedbackCategory, type FeedbackCategory, type FeedbackInput } from '@/lib/feedback/validate';

export const FEEDBACK_RATE_LIMIT = 5;
export const FEEDBACK_RATE_WINDOW_MS = 10 * 60_000;

export class FeedbackRateLimitError extends Error {
  constructor() {
    super('Too many feedback messages, try again later');
  }
}

/** Stores one message for the signed-in user; throws FeedbackRateLimitError past the limit. */
export async function insertFeedback(
  db: D1DatabaseLike,
  userId: string,
  input: FeedbackInput,
  now: number = Date.now()
): Promise<void> {
  const recent = await db
    .prepare('SELECT COUNT(*) AS n FROM feedback WHERE user_id = ? AND created_at > ?')
    .bind(userId, now - FEEDBACK_RATE_WINDOW_MS)
    .first<number>('n');
  if (Number(recent ?? 0) >= FEEDBACK_RATE_LIMIT) throw new FeedbackRateLimitError();
  await db
    .prepare('INSERT INTO feedback (user_id, category, message, page, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(userId, input.category, input.message, input.page, now)
    .run();
}

export interface AdminFeedbackItem {
  id: number;
  userId: string;
  email: string;
  name: string;
  category: FeedbackCategory;
  message: string;
  page: string | null;
  createdAt: number;
  resolvedAt: number | null;
}

/** Admin-only cross-user read. Call only after isAdminUser(). */
export async function listFeedbackForAdmin(db: D1DatabaseLike, limit = 500): Promise<AdminFeedbackItem[]> {
  const { results } = await db
    .prepare(
      `SELECT f.id, f.user_id, f.category, f.message, f.page, f.created_at, f.resolved_at, u.email, u.name
       FROM feedback f LEFT JOIN users u ON u.id = f.user_id
       ORDER BY f.created_at DESC, f.id DESC LIMIT ?`
    )
    .bind(limit)
    .all<Record<string, unknown>>();
  return (results || []).map((row) => ({
    id: Number(row.id),
    userId: String(row.user_id ?? ''),
    email: String(row.email ?? ''),
    name: String(row.name ?? ''),
    category: isFeedbackCategory(row.category) ? row.category : 'other',
    message: String(row.message ?? ''),
    page: row.page == null ? null : String(row.page),
    createdAt: Number(row.created_at ?? 0),
    resolvedAt: row.resolved_at == null ? null : Number(row.resolved_at),
  }));
}

/** Admin-only: marks a message resolved (or reopens it). Returns false when the id does not exist. */
export async function setFeedbackResolved(
  db: D1DatabaseLike,
  id: number,
  resolved: boolean,
  now: number = Date.now()
): Promise<boolean> {
  const exists = await db.prepare('SELECT id FROM feedback WHERE id = ?').bind(id).first<number>('id');
  if (exists == null) return false;
  await db
    .prepare('UPDATE feedback SET resolved_at = ? WHERE id = ?')
    .bind(resolved ? now : null, id)
    .run();
  return true;
}

import type { D1DatabaseLike } from './d1';

/**
 * Tables holding one user's rows, children before parents so foreign keys never block a delete.
 * study_nodes is shared (positions keyed by FEN) and holds no user data. payment_orders and
 * payment_unmatched are kept on purpose: they are the record of money received. premium_grants is kept
 * so a deleted and re-created account cannot earn the same gift twice.
 */
export const USER_TABLES = [
  'study_review_logs',
  'study_xp_days',
  'study_deviations',
  'study_cards',
  'study_edges',
  'study_repertoires',
  'feedback',
  'user_notices',
  'usage_events',
  'scoresheet_scans',
  'product_events',
  'user_visit_days',
  'linked_accounts',
  'referral_codes',
  'email_log',
  'password_accounts',
] as const;

/** Deletes every row the user owns and their users row, in one batch. */
export async function deleteUserData(db: D1DatabaseLike, userId: string): Promise<void> {
  if (!userId) throw new Error('userId required');
  await db.batch([
    ...USER_TABLES.map((table) => db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).bind(userId)),
    db.prepare('DELETE FROM users WHERE id = ?').bind(userId),
  ]);
}

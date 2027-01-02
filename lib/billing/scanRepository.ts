import type { D1DatabaseLike } from '@/lib/db/d1';
import { PremiumRequiredError } from './errors';
import { FREE_LIMITS } from './plans';

/** Photos one user may have read in 24 hours, Premium included: each read costs money. */
export const SCANS_PER_DAY = 40;

export class ScanRateLimitError extends Error {}

const since = async (db: D1DatabaseLike, userId: string, from: number) =>
  Number(
    (await db.prepare('SELECT COUNT(*) AS n FROM scoresheet_scans WHERE user_id = ? AND created_at >= ?').bind(userId, from).first<{ n: number }>())?.n ?? 0
  );

/** Throws when the user may not scan now. Call before reading the photo; record the scan only when it was read. */
export async function assertCanScan(db: D1DatabaseLike, userId: string, premium: boolean, now = Date.now()): Promise<void> {
  if ((await since(db, userId, now - 86_400_000)) >= SCANS_PER_DAY) throw new ScanRateLimitError('scan_rate_limit');
  const limit = FREE_LIMITS.scoresheetPerMonth;
  if (premium || limit === null) return;
  const d = new Date(now);
  const used = await since(db, userId, Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  if (used >= limit) throw new PremiumRequiredError('scoresheet', limit, used);
}

export async function recordScan(db: D1DatabaseLike, userId: string, now = Date.now()): Promise<void> {
  await db.prepare('INSERT INTO scoresheet_scans (user_id, created_at) VALUES (?, ?)').bind(userId, now).run();
}

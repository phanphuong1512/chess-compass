import type { D1DatabaseLike } from '@/lib/db/d1';
import { PremiumRequiredError } from './errors';
import { FREE_LIMITS } from './plans';
import { countLines } from './lines';

export type UsageKind = 'scout' | 'game_review';

export function isUsageKind(v: unknown): v is UsageKind {
  return v === 'scout' || v === 'game_review';
}

/** Calendar month in UTC, e.g. "2026-12". */
export function usagePeriod(now: number): string {
  const d = new Date(now);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function limitFor(kind: UsageKind): number {
  return kind === 'scout' ? (FREE_LIMITS.scoutPerMonth ?? Infinity) : (FREE_LIMITS.gameReviewPerMonth ?? Infinity);
}

/** Normalises the thing being counted (a player name, a game id) so case and spaces do not count twice. */
export function normaliseSubject(subject: unknown): string | null {
  if (typeof subject !== 'string') return null;
  const s = subject.trim().toLowerCase();
  return s.length > 0 && s.length <= 600 ? s : null;
}

export interface UsageState {
  kind: UsageKind;
  used: number;
  limit: number | null;
  period: string;
}

export async function getUsage(db: D1DatabaseLike, userId: string, premium: boolean, now = Date.now()): Promise<UsageState[]> {
  const period = usagePeriod(now);
  const rows = await db
    .prepare('SELECT kind, COUNT(*) AS n FROM usage_events WHERE user_id = ? AND period = ? GROUP BY kind')
    .bind(userId, period)
    .all<{ kind: UsageKind; n: number }>();
  const used = (k: UsageKind) => Number(rows.results.find((r) => r.kind === k)?.n ?? 0);
  return (['scout', 'game_review'] as const).map((kind) => ({ kind, used: used(kind), limit: premium ? null : limitFor(kind), period }));
}

/**
 * Counts one use of `subject` this month. Reusing a subject already counted this month is free.
 * Free users past the limit get PremiumRequiredError; Premium users are never limited.
 */
export async function recordUsage(
  db: D1DatabaseLike,
  userId: string,
  kind: UsageKind,
  subject: string,
  premium: boolean,
  now = Date.now()
): Promise<UsageState> {
  const period = usagePeriod(now);
  const counted = await db
    .prepare('SELECT 1 AS x FROM usage_events WHERE user_id = ? AND kind = ? AND period = ? AND subject = ?')
    .bind(userId, kind, period, subject)
    .first<{ x: number }>();
  const countRow = await db
    .prepare('SELECT COUNT(*) AS n FROM usage_events WHERE user_id = ? AND kind = ? AND period = ?')
    .bind(userId, kind, period)
    .first<{ n: number }>();
  let used = Number(countRow?.n ?? 0);
  const limit = limitFor(kind);
  if (!counted) {
    if (!premium && used >= limit) throw new PremiumRequiredError(kind, limit, used);
    await db
      .prepare('INSERT OR IGNORE INTO usage_events (user_id, kind, period, subject, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(userId, kind, period, subject, now)
      .run();
    used += 1;
  }
  return { kind, used, limit: premium ? null : limit, period };
}

/** The user's repertoire lines, counted the way the free-plan cap counts them. */
export async function getLineCount(db: D1DatabaseLike, userId: string): Promise<number> {
  const { results } = await db
    .prepare('SELECT repertoire_id, from_node_id, to_node_id FROM study_edges WHERE user_id = ?')
    .bind(userId)
    .all<{ repertoire_id: string; from_node_id: string; to_node_id: string }>();
  return countLines(results.map((r) => ({ repertoireId: r.repertoire_id, fromNodeId: r.from_node_id, toNodeId: r.to_node_id })));
}

import type { FSRSCard } from '@/types/chess';
import { SRS_STEP_DAYS, getCurrentStepIndex, isCardDueForReview } from './scheduler';

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export interface ForecastDay {
  /** Local midnight of the day. */
  day: number;
  /** Cards that come due on this day; day 0 also holds everything already due. */
  count: number;
}

/** Reviews coming due over the next `days` days, starting today. */
export function dueForecast(cards: FSRSCard[], now: number = Date.now(), days = 7): ForecastDay[] {
  const today = startOfDay(now);
  const out: ForecastDay[] = Array.from({ length: days }, (_, i) => ({ day: today + i * DAY, count: 0 }));
  for (const card of cards) {
    if (card.reps === 0 || card.state === 'new') continue;
    if (isCardDueForReview(card, now)) {
      out[0].count++;
      continue;
    }
    const idx = Math.floor((startOfDay(card.dueDate) - today) / DAY);
    if (idx >= 0 && idx < days) out[idx].count++;
  }
  return out;
}

export interface CardMix {
  /** Never studied. */
  unseen: number;
  /** Studied, not yet stable (learning or relearning). */
  learning: number;
  /** Due for review now. */
  due: number;
  /** Studied and not due. */
  solid: number;
  total: number;
}

/** How a set of positions splits by study state; every card lands in exactly one bucket. */
export function cardMix(cards: FSRSCard[], totalPositions: number, now: number = Date.now()): CardMix {
  let learning = 0;
  let due = 0;
  let solid = 0;
  for (const card of cards) {
    if (card.reps === 0 || card.state === 'new') continue;
    if (card.state === 'learning' || card.state === 'relearning') learning++;
    else if (isCardDueForReview(card, now)) due++;
    else solid++;
  }
  const studied = learning + due + solid;
  const total = Math.max(totalPositions, studied);
  return { unseen: total - studied, learning, due, solid, total };
}

export interface LevelMix {
  /** Never studied. */
  unseen: number;
  /** levels[0] is Lv1 … levels[4] is Lv5. */
  levels: number[];
  total: number;
}

/**
 * How studied positions split by level, from the interval until the next review: Lv1 under 3 days
 * (and cards still in learning or relearning), Lv2 from 3, Lv3 from 7, Lv4 from 14, Lv5 from 30.
 * The same thresholds hold in step-ladder and FSRS mode, so a level means the same in both.
 */
export function levelMix(cards: FSRSCard[], totalPositions: number): LevelMix {
  const levels = SRS_STEP_DAYS.map(() => 0);
  let studied = 0;
  for (const card of cards) {
    if (card.reps === 0 || card.state === 'new') continue;
    studied++;
    levels[Math.max(0, getCurrentStepIndex(card, SRS_STEP_DAYS))]++;
  }
  const total = Math.max(totalPositions, studied);
  return { unseen: total - studied, levels, total };
}

/** Timestamp of the most recent review across all cards, or null if none. */
export function lastReviewedAt(cards: FSRSCard[]): number | null {
  let best = 0;
  for (const card of cards) if (card.reps > 0 && card.lastReview > best) best = card.lastReview;
  return best > 0 ? best : null;
}

/**
 * Positions the user is drilled on, per repertoire: the positions reached by the repertoire
 * side's own moves. Cards also exist for opponent moves (every saved move gets one), but those
 * are never asked, so they must not count towards totals or progress.
 */
export function drillTargets(
  repertoires: Array<{ id: string; color: 'white' | 'black' }>,
  edges: Array<{ repertoireId: string; fromNodeId: string; toNodeId: string }>
): Map<string, Set<string>> {
  const colorOf = new Map(repertoires.map((r) => [r.id, r.color === 'white' ? 'w' : 'b']));
  const out = new Map<string, Set<string>>(repertoires.map((r) => [r.id, new Set<string>()]));
  for (const e of edges) {
    const side = colorOf.get(e.repertoireId);
    if (side && e.fromNodeId.split(' ')[1] === side) out.get(e.repertoireId)!.add(e.toNodeId);
  }
  return out;
}

/** Cards for positions the user is actually drilled on (see drillTargets). */
export function drillCards(cards: FSRSCard[], targets: Map<string, Set<string>>): FSRSCard[] {
  return cards.filter((c) => {
    if (c.repertoireId) return targets.get(c.repertoireId)?.has(c.nodeId) ?? false;
    for (const set of targets.values()) if (set.has(c.nodeId)) return true;
    return false;
  });
}

/** Number of drilled positions across repertoires. */
export function drillTotal(targets: Map<string, Set<string>>): number {
  let n = 0;
  for (const set of targets.values()) n += set.size;
  return n;
}

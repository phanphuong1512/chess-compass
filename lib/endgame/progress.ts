/**
 * Mastery of endgame positions, a three-step spaced check:
 * a clean run solves a position (stage 1); another clean run at least 2 days later
 * confirms it (stage 2); one more at least 7 days after that masters it (stage 3).
 * A clean run sooner than the interval counts as practice and changes nothing.
 * A failed run puts the position on the "to revisit" list until the next clean run.
 */
export type Stage = 0 | 1 | 2 | 3;

export interface PositionProgress {
  stage: Stage;
  /** When the current stage was reached (ms). */
  stageAt: number | null;
  attempts: number;
  cleanRuns: number;
  revisit: boolean;
  marked: boolean;
  lastPlayedAt: number | null;
}

export type ProgressMap = Record<string, PositionProgress>;

export const DAY = 86_400_000;
export const STAGE_INTERVAL_DAYS: Record<1 | 2, number> = { 1: 2, 2: 7 };

export const EMPTY_PROGRESS: PositionProgress = {
  stage: 0,
  stageAt: null,
  attempts: 0,
  cleanRuns: 0,
  revisit: false,
  marked: false,
  lastPlayedAt: null,
};

export type RunResult = 'clean' | 'assisted' | 'failed';

export interface RunOutcome {
  next: PositionProgress;
  /** The stage reached by this run, when it moved up. */
  advancedTo: Stage | null;
  /** When the next stage can be earned (ms), if there is one. */
  nextStageAt: number | null;
}

export function nextStageAt(p: PositionProgress): number | null {
  if (p.stage === 0 || p.stage === 3 || p.stageAt === null) return p.stage === 0 ? 0 : null;
  return p.stageAt + STAGE_INTERVAL_DAYS[p.stage] * DAY;
}

/**
 * Apply one run. `assisted` means the goal was reached with a hint, a take-back or
 * after a mistake: it neither advances nor fails the position.
 */
export function recordRun(prev: PositionProgress | undefined, result: RunResult, now: number): RunOutcome {
  const p = { ...(prev ?? EMPTY_PROGRESS) };
  p.attempts += 1;
  p.lastPlayedAt = now;
  let advancedTo: Stage | null = null;
  if (result === 'failed') {
    p.revisit = true;
  } else if (result === 'clean') {
    p.cleanRuns += 1;
    p.revisit = false;
    const due = nextStageAt(p);
    if (p.stage < 3 && due !== null && now >= due) {
      p.stage = (p.stage + 1) as Stage;
      p.stageAt = now;
      advancedTo = p.stage;
    }
  }
  return { next: p, advancedTo, nextStageAt: nextStageAt(p) };
}

export function toggleMark(prev: PositionProgress | undefined): PositionProgress {
  const p = { ...(prev ?? EMPTY_PROGRESS) };
  p.marked = !p.marked;
  return p;
}

export const PROGRESS_KEY = 'cc_endgame_progress';

export function parseProgress(raw: string | null): ProgressMap {
  if (!raw) return {};
  try {
    const obj: unknown = JSON.parse(raw);
    if (typeof obj !== 'object' || obj === null) return {};
    const out: ProgressMap = {};
    for (const [id, v] of Object.entries(obj as Record<string, unknown>)) {
      if (typeof v !== 'object' || v === null) continue;
      const o = v as Record<string, unknown>;
      const stage = Number(o.stage);
      out[id] = {
        stage: (stage >= 0 && stage <= 3 ? Math.floor(stage) : 0) as Stage,
        stageAt: typeof o.stageAt === 'number' ? o.stageAt : null,
        attempts: Math.max(0, Number(o.attempts) || 0),
        cleanRuns: Math.max(0, Number(o.cleanRuns) || 0),
        revisit: o.revisit === true,
        marked: o.marked === true,
        lastPlayedAt: typeof o.lastPlayedAt === 'number' ? o.lastPlayedAt : null,
      };
    }
    return out;
  } catch {
    return {};
  }
}

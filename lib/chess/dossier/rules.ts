/**
 * The thresholds behind every judgement in the Scout report. The verdicts and sentences
 * (insights.ts) and the game plan (index.ts) both call these, so the headline, the
 * sections and the plan cannot disagree about the same numbers.
 */
import type { OpponentDossier, PsychologyStats } from './index';

/** Points off the player's own average with a colour at which an opening family is a weak spot or a strength. */
export const OPENING_GAP = 10;

/** Below this score an opening is a weak spot whatever their average: they lose clearly more than they win. */
export const OPENING_LOSING = 40;

/**
 * Whether an opening row (one family, one colour) is a weak spot, a strength or neither.
 * A weak spot scores OPENING_GAP points under their average with that colour, or under OPENING_LOSING.
 * A strength scores OPENING_GAP points over that average.
 */
export function openingGapTone(row: { games: number; score: number; delta: number }, minGames: number): 'leak' | 'strength' | null {
  if (row.games < minGames) return null;
  if (row.delta <= -OPENING_GAP || row.score < OPENING_LOSING) return 'leak';
  if (row.delta >= OPENING_GAP) return 'strength';
  return null;
}

/** Share of losses lost on time, only once there are at least 5 losses to take a share of. */
export function reliableFlagRate(p: PsychologyStats): number | null {
  const losses = Object.values(p.terminations.losses).reduce<number>((a, b) => a + (b ?? 0), 0);
  return losses >= 5 ? p.flagRate : null;
}

/** Many losses on time: more than 15% of losses, and at least 3 of them. */
export function losesOnTime(p: PsychologyStats): boolean {
  return p.flagRate !== null && p.flagRate > 15 && (p.terminations.losses.timeout ?? 0) >= 3;
}

/** They resign early: more than 30% of losses by resignation (at least 3), at move 30 or earlier on average. */
export function resignsEarly(p: PsychologyStats): boolean {
  return (
    p.avgResignMove !== null &&
    p.avgResignMove <= 30 &&
    (p.resignationRate ?? 0) > 30 &&
    (p.terminations.losses.resign ?? 0) >= 3
  );
}

export const LONG_LOSS_STREAK = 6;

/** Games played soon after a loss needed before tilt is judged at all. */
export const TILT_MIN_GAMES = 8;

/** Score in the game after a loss minus the overall score, when there are enough such games. */
export function tiltGap(d: Pick<OpponentDossier, 'psychology' | 'overall'>): number | null {
  const post = d.psychology.tilt.postLoss;
  return post.games >= TILT_MIN_GAMES ? post.score - d.overall.score : null;
}
export const tilts = (gap: number | null) => gap !== null && gap <= -8;
export const shakesOffLosses = (gap: number | null) => gap !== null && gap >= -2;
/** The tilt score (50 + 2 × drop after a loss) at which tilt is high, and above which it is moderate: the same cut-offs as tilts / shakesOffLosses. */
export const TILT_SCORE_HIGH = 66;
export const TILT_SCORE_MODERATE = 54;

/** Later games of a session minus the first three, when both have at least 5 games. */
export function sessionFade(p: PsychologyStats): number | null {
  const { early, late } = p.session;
  return early.games >= 5 && late.games >= 5 ? late.score - early.score : null;
}
export const fades = (fade: number | null) => fade !== null && fade <= -12;

/** Structures at or below / at or above these scores are their weak / strong ground. */
export const STRUCTURE_WEAK = 45;
export const STRUCTURE_STRONG = 60;

/** Share of games in time trouble at which time trouble is called frequent, or rare. */
export const TIME_TROUBLE_OFTEN = 25;
export const TIME_TROUBLE_RARE = 10;

/** Score in games that reach an endgame minus the overall score, when at least 5 do. */
export function endgameGap(d: Pick<OpponentDossier, 'endgames' | 'overall'>): number | null {
  return d.endgames.reached.games >= 5 ? d.endgames.reached.score - d.overall.score : null;
}
export const endgameStrong = (gap: number | null) => gap !== null && gap >= 5;
export const endgameWeak = (gap: number | null) => gap !== null && gap <= -8;
/** An endgame type at or below this score is a weak spot; at or above the second, it goes well. */
export const ENDGAME_TYPE_WEAK = 40;
export const ENDGAME_TYPE_STRONG = 65;

/** Converting winning positions and saving lost ones, judged from at least 5 chances. */
export const MIN_CHANCES = 5;
export const convertsPoorly = (rate: number | null, chances: number) => rate !== null && chances >= MIN_CHANCES && rate < 60;
export const convertsWell = (rate: number | null, chances: number) => rate !== null && chances >= MIN_CHANCES && rate >= 80;
export const defendsStubbornly = (rate: number | null, chances: number) => rate !== null && chances >= MIN_CHANCES && rate >= 30;
export const collapsesWhenWorse = (rate: number | null, chances: number) => rate !== null && chances >= MIN_CHANCES && rate <= 10;

import { tk } from '@/lib/i18n';
import { boardsOf, buildGameFacts, judgePly, whiteWinPercent, type EndgameType, type Phase } from '@/lib/chess/dossier/facts';
import { divideGame, moveAccuracy, phaseOfPly } from '@/lib/chess/lichessModel';
import { findPlayerMistakes, hasEvals } from '@/lib/chess/mistakes';
import { THEMES, themeOf, type ThemeId } from '@/lib/chess/mistakeThemes';
import type { OpponentGameSummary, PlyEval } from '@/lib/chess/opponentScout';

/*
 * A player's strengths and weaknesses from their analysed games. Every number is a plain share or average that can
 * be explained in one sentence; an axis without enough games or moves has no value.
 */

export type AxisId = Phase | 'tactics' | 'conversion' | 'stability';

export interface Axis {
  id: AxisId;
  label: string;
  /** 0–100, or null under the minimum sample. */
  value: number | null;
  /** What the value counts, e.g. 42 of 50. */
  n: number;
  /** One sentence on how it is measured. */
  meaning: string;
}

export interface Strength {
  id: string;
  label: string;
  value: number;
  n: number;
  unit: 'moves' | 'games' | 'chances';
}

export interface Weakness {
  theme: ThemeId;
  label: string;
  positions: number;
  games: number;
  /** Average loss of winning chances per position, in points of 100. */
  avgLoss: number;
}

export interface SkillProfile {
  games: number;
  accuracy: number | null;
  conversion: { chances: number; won: number; rate: number | null };
  axes: Axis[];
  phases: Array<{ id: Phase; label: string; accuracy: number | null; moves: number; mistakes: number }>;
  strengths: Strength[];
  weaknesses: Weakness[];
}

const MIN_MOVES = 30;
const MIN_GAMES = 5;
const MIN_CHANCES = 4;
/** Winning chances from which a game counts as won, and the drop that counts as a serious mistake. */
const WINNING = 85;
const BLUNDER = 30;

const PHASE_LABEL: Record<Phase, string> = { opening: tk('Opening'), middlegame: tk('Middlegame'), endgame: tk('Endgame') };
const ENDGAME_LABEL: Record<EndgameType, string> = {
  pawn: tk('Pawn endings'),
  rook: tk('Rook endings'),
  minor: tk('Minor-piece endings'),
  'rook-minor': tk('Rook + minor piece'),
  queen: tk('Queen endings'),
  'queen-other': tk('Queen + other pieces'),
};
const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
const pct = (part: number, all: number) => Math.round((part / all) * 100);

/** `pause` runs between games: a long list takes seconds, and the page must stay usable. */
export async function buildSkillProfile(games: OpponentGameSummary[], pause?: () => Promise<void>): Promise<SkillProfile> {
  const acc: Record<Phase, number[]> = { opening: [], middlegame: [], endgame: [] };
  const serious: Record<Phase, number> = { opening: 0, middlegame: 0, endgame: 0 };
  let chances = 0;
  let taken = 0;
  let winning = 0;
  let won = 0;
  let losing = 0;
  let saved = 0;
  let clean = 0;
  let piecesKept = 0;
  const endings = new Map<EndgameType, { n: number; points: number }>();
  const themes = new Map<ThemeId, { positions: number; games: Set<string>; loss: number }>();
  const analysed = games.filter(hasEvals);

  for (const game of analysed) {
    await pause?.();
    const evals = game.evals!;
    const mine = (e: PlyEval) => (game.side === 'w' ? whiteWinPercent(e) : 100 - whiteWinPercent(e));
    const division = divideGame(boardsOf(game));
    let max = 0;
    let min = 100;
    let worst = 0;
    for (let i = game.side === 'w' ? 0 : 1; i < game.moves.length; i += 2) {
      const judged = judgePly(evals, i, game.side, game.moves[i].uci);
      if (!judged) continue;
      const before = mine(judged.before);
      const after = mine(judged.after);
      const loss = Math.max(0, before - after);
      const phase = phaseOfPly(division, i);
      acc[phase].push(moveAccuracy(before, after));
      if (judged.severity === 'mistake' || judged.severity === 'blunder') serious[phase]++;
      max = Math.max(max, after);
      min = Math.min(min, after);
      worst = Math.max(worst, loss);
      // The other side has just gone wrong: was it used?
      const earlier = i >= 2 ? judgePly(evals, i - 1, game.side === 'w' ? 'b' : 'w') : null;
      if (earlier && before - mine(earlier.before) >= 10) {
        chances++;
        if (loss < 5) taken++;
      }
    }
    const score = game.result === 'win' ? 1 : game.result === 'draw' ? 0.5 : 0;
    if (max >= WINNING) {
      winning++;
      if (score === 1) won++;
    }
    if (min <= 100 - WINNING) {
      losing++;
      if (score > 0) saved++;
    }
    if (worst < BLUNDER) clean++;

    let hung = false;
    for (const m of findPlayerMistakes(game)) {
      const id = themeOf(m);
      hung ||= id === 'hanging';
      const t = themes.get(id) ?? { positions: 0, games: new Set<string>(), loss: 0 };
      t.positions++;
      t.games.add(game.id);
      t.loss += m.loss;
      themes.set(id, t);
    }
    if (!hung) piecesKept++;
    const ending = buildGameFacts(game).endgame?.type;
    if (ending) {
      const e = endings.get(ending) ?? { n: 0, points: 0 };
      e.n++;
      e.points += score;
      endings.set(ending, e);
    }
  }

  const phases = (['opening', 'middlegame', 'endgame'] as const).map((id) => ({
    id,
    label: PHASE_LABEL[id],
    accuracy: acc[id].length >= MIN_MOVES ? Math.round(mean(acc[id])!) : null,
    moves: acc[id].length,
    mistakes: serious[id],
  }));
  const conversion = { chances: winning, won, rate: winning >= MIN_CHANCES ? pct(won, winning) : null };
  const tactics = chances >= MIN_CHANCES * 2 ? pct(taken, chances) : null;
  const stability = analysed.length >= MIN_GAMES ? pct(clean, analysed.length) : null;
  const all = [...acc.opening, ...acc.middlegame, ...acc.endgame];
  const overall = mean(all);

  const axes: Axis[] = [
    ...phases.map((p) => ({ id: p.id, label: p.label, value: p.accuracy, n: p.moves, meaning: tk('Accuracy of your moves in this phase.') })),
    { id: 'tactics', label: tk('Tactics'), value: tactics, n: chances, meaning: tk('How often you used a mistake by the other side.') },
    { id: 'conversion', label: tk('Conversion'), value: conversion.rate, n: winning, meaning: tk('Games won out of those where you had a winning position.') },
    { id: 'stability', label: tk('Stability'), value: stability, n: analysed.length, meaning: tk('Games without one big blunder.') },
  ];

  // A strength is something clearly above a plain reference, never just "the least bad".
  const candidates: Array<Strength & { over: number }> = [];
  const add = (s: Strength, reference: number) => s.value > reference && candidates.push({ ...s, over: (s.value - reference) / (100 - reference) });
  const phaseStrength: Record<Phase, string> = { opening: tk('Accurate openings'), middlegame: tk('Accurate middlegames'), endgame: tk('Accurate endgames') };
  for (const p of phases) if (p.accuracy !== null && overall !== null) add({ id: p.id, label: phaseStrength[p.id], value: p.accuracy, n: p.moves, unit: 'moves' }, Math.max(80, overall));
  if (tactics !== null) add({ id: 'tactics', label: tk('Punishes mistakes'), value: tactics, n: chances, unit: 'chances' }, 65);
  if (conversion.rate !== null) add({ id: 'conversion', label: tk('Wins won positions'), value: conversion.rate, n: winning, unit: 'games' }, 75);
  if (losing >= MIN_CHANCES) add({ id: 'comeback', label: tk('Saves lost positions'), value: pct(saved, losing), n: losing, unit: 'games' }, 20);
  if (analysed.length >= MIN_GAMES) {
    add({ id: 'pieces', label: tk('Keeps pieces protected'), value: pct(piecesKept, analysed.length), n: analysed.length, unit: 'games' }, 75);
    add({ id: 'stability', label: tk('Few big blunders'), value: stability!, n: analysed.length, unit: 'games' }, 65);
  }
  for (const [type, e] of endings) if (e.n >= MIN_CHANCES) add({ id: `endgame-${type}`, label: ENDGAME_LABEL[type], value: pct(e.points, e.n), n: e.n, unit: 'games' }, 55);

  return {
    games: analysed.length,
    accuracy: overall === null ? null : Math.round(overall * 10) / 10,
    conversion,
    axes,
    phases,
    strengths: candidates
      .sort((a, b) => b.over - a.over)
      .slice(0, 3)
      .map(({ over: _over, ...s }) => s),
    weaknesses: [...themes]
      .filter(([, t]) => t.positions >= 2)
      .sort((a, b) => b[1].loss - a[1].loss)
      .slice(0, 3)
      .map(([theme, t]) => ({ theme, label: THEMES[theme].label, positions: t.positions, games: t.games.size, avgLoss: Math.round(t.loss / t.positions) })),
  };
}

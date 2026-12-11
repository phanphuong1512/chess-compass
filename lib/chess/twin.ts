import { Chess } from 'chess.js';
import { normalizeFen4, type IndexedOpponentSample, type OpponentGameSummary, type PlyEval } from './opponentScout';

/**
 * A sparring bot that plays like one player: their own moves while the game is in positions they
 * have reached before, then engine candidates chosen to match how much they lose per move and how
 * often they capture and give check. Everything here is pure, so the model is testable; the engine
 * search lives in the component.
 */

export type GamePhase = 'opening' | 'middlegame' | 'endgame';

export interface BookMove {
  san: string;
  uci: string;
  /** Games (or weight) behind this move. */
  count: number;
}

export interface TwinProfile {
  name: string;
  /** Median rating over the sample's games, or the level chosen for a generic bot. */
  rating: number | null;
  games: number;
  /**
   * Centipawn losses the player actually made, by phase, measured from per-move evaluations.
   * Empty when the games carry no evaluations: the rating model is used instead.
   */
  losses: Record<GamePhase, number[]>;
  /** Where the error model comes from. */
  errorSource: 'measured' | 'rating';
  /** Share of the player's middlegame moves that capture / give check, against their opponents'. */
  style: { captureRate: number; checkRate: number; aggression: number };
}

/** Engine line for a candidate move, scored from the side to move. */
export interface Candidate {
  uci: string;
  san: string;
  /** Centipawns from the side to move; mates mapped to ±(10000 - n). */
  score: number;
}

const MAX_LOSS = 1000;
/** Losses measured from fewer moves than this fall back to the rating model for that phase. */
const MIN_PHASE_SAMPLES = 30;

export function phaseOf(fen: string, ply: number): GamePhase {
  const board = fen.split(' ')[0] ?? '';
  const pieces = board.replace(/[^nbrqNBRQ]/g, '').length;
  if (pieces <= 6) return 'endgame';
  if (ply < 20) return 'opening';
  return 'middlegame';
}

function evalForMover(e: PlyEval | null | undefined, mover: 'w' | 'b'): number | null {
  if (!e) return null;
  let cp: number;
  if (e.mate !== null && e.mate !== undefined) cp = e.mate > 0 ? MAX_LOSS : -MAX_LOSS;
  else if (e.cp !== null && e.cp !== undefined) cp = Math.max(-MAX_LOSS, Math.min(MAX_LOSS, e.cp));
  else return null;
  return mover === 'w' ? cp : -cp;
}

/** Losses per phase for the player's moves in games whose plies carry evaluations. */
export function measuredLosses(games: OpponentGameSummary[]): Record<GamePhase, number[]> {
  const out: Record<GamePhase, number[]> = { opening: [], middlegame: [], endgame: [] };
  for (const g of games) {
    const evals = g.evals;
    if (!evals || evals.length === 0) continue;
    for (let ply = 0; ply < g.moves.length; ply++) {
      const mover: 'w' | 'b' = ply % 2 === 0 ? 'w' : 'b';
      if (mover !== g.side) continue;
      const before = ply === 0 ? (mover === 'w' ? 20 : -20) : evalForMover(evals[ply - 1], mover);
      const after = evalForMover(evals[ply], mover);
      if (before === null || after === null) continue;
      out[phaseOf(g.moves[ply].beforeFen, ply)].push(Math.max(0, Math.min(MAX_LOSS, before - after)));
    }
  }
  return out;
}

/** Style rates of the player against the same rates of the people they played. */
export function measuredStyle(games: OpponentGameSummary[]): TwinProfile['style'] {
  let mine = 0;
  let myCap = 0;
  let myChk = 0;
  let theirs = 0;
  let theirCap = 0;
  let theirChk = 0;
  for (const g of games) {
    g.moves.forEach((m, ply) => {
      if (ply < 16 || ply > 80) return;
      const mover: 'w' | 'b' = ply % 2 === 0 ? 'w' : 'b';
      const cap = m.san.includes('x') ? 1 : 0;
      const chk = /[+#]/.test(m.san) ? 1 : 0;
      if (mover === g.side) {
        mine++;
        myCap += cap;
        myChk += chk;
      } else {
        theirs++;
        theirCap += cap;
        theirChk += chk;
      }
    });
  }
  const captureRate = mine ? myCap / mine : 0;
  const checkRate = mine ? myChk / mine : 0;
  const base = theirs ? (theirCap + theirChk) / theirs : 0;
  const aggression = base > 0 ? (captureRate + checkRate) / base : 1;
  return { captureRate, checkRate, aggression: Math.max(0.5, Math.min(2, aggression)) };
}

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export function buildTwinProfile(sample: Pick<IndexedOpponentSample, 'games' | 'opponent'>): TwinProfile {
  const losses = measuredLosses(sample.games);
  const measured = Object.values(losses).some((l) => l.length >= MIN_PHASE_SAMPLES);
  return {
    name: sample.opponent.username,
    rating: median(sample.games.map((g) => g.rating).filter((r): r is number => typeof r === 'number' && r > 0)),
    games: sample.games.length,
    losses,
    errorSource: measured ? 'measured' : 'rating',
    style: measuredStyle(sample.games),
  };
}

/** A bot at a chosen rating with a neutral style (the repertoire sparring partner). */
export function ratingProfile(name: string, rating: number): TwinProfile {
  return {
    name,
    rating,
    games: 0,
    losses: { opening: [], middlegame: [], endgame: [] },
    errorSource: 'rating',
    style: { captureRate: 0, checkRate: 0, aggression: 1 },
  };
}

/**
 * Average loss per move for a rating, by phase. Anchored on published ACPL by rating band
 * (about 100 at 1000, 60 at 1500, 35 at 2000, 18 at 2500); openings are played more accurately.
 */
export function meanLossForRating(rating: number, phase: GamePhase): number {
  const r = Math.max(600, Math.min(2800, rating));
  const middle = Math.max(12, 100 * Math.pow(0.35, (r - 1000) / 1000));
  return phase === 'opening' ? middle * 0.5 : phase === 'endgame' ? middle * 1.2 : middle;
}

/** A loss target for the next move: one of the player's own losses, or a draw from the rating model. */
export function sampleLoss(profile: TwinProfile, phase: GamePhase, rng: () => number): number {
  const own = profile.losses[phase];
  if (own.length >= MIN_PHASE_SAMPLES) return own[Math.floor(rng() * own.length)];
  const mean = meanLossForRating(profile.rating ?? 1500, phase);
  // Exponential: most moves near best, a long tail of mistakes.
  return Math.min(MAX_LOSS, -mean * Math.log(1 - rng() * 0.999));
}

/** Weighted pick from the player's own moves in this position. */
export function pickBookMove(moves: BookMove[], rng: () => number): BookMove | null {
  const total = moves.reduce((s, m) => s + Math.max(0, m.count), 0);
  if (total <= 0) return null;
  let x = rng() * total;
  for (const m of moves) {
    x -= Math.max(0, m.count);
    if (x < 0) return m;
  }
  return moves[moves.length - 1];
}

/**
 * Engine candidate closest to the sampled loss, with a style pull: an aggressive player's captures
 * and checks count as if they lost less, a quiet player's as if they lost more.
 */
export function pickEngineMove(candidates: Candidate[], targetLoss: number, profile: TwinProfile): Candidate | null {
  if (candidates.length === 0) return null;
  const best = Math.max(...candidates.map((c) => c.score));
  const pull = (profile.style.aggression - 1) * 40;
  let pick = candidates[0];
  let bestCost = Infinity;
  for (const c of candidates) {
    const loss = best - c.score;
    const sharp = c.san.includes('x') || /[+#]/.test(c.san);
    const cost = Math.abs(loss - targetLoss) - (sharp ? pull : 0);
    if (cost < bestCost) {
      bestCost = cost;
      pick = c;
    }
  }
  return pick;
}

/** The player's moves in a position, from the scouting sample. */
export function sampleBook(sample: Pick<IndexedOpponentSample, 'positions'>, side: 'w' | 'b', fen: string): BookMove[] {
  const map = sample.positions[side].get(normalizeFen4(fen));
  if (!map) return [];
  return [...map.values()].map((m) => ({ san: m.san, uci: m.uci, count: m.matches.length }));
}

/** Legal SAN for a UCI move in a position, or null. */
export function uciToSan(fen: string, uci: string): string | null {
  try {
    const c = new Chess(fen);
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined });
    return m ? m.san : null;
  } catch {
    return null;
  }
}

/** Seeded random numbers (mulberry32), so tests and replays are repeatable. */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Opponent dossier: turns one opponent's indexed games into an exploit report.
 * Pure: no React, no window. See openspec/changes/add-opponent-dossier/design.md for formulas.
 */
import type { OpponentGameSummary, OpponentPlatform } from '@/lib/chess/opponentScout';
import { buildGameFacts, type EndgameType, type GameFacts, type Phase, type Severity } from './facts';
import { STRUCTURES, type StructureId } from './pawnStructure';
import type { Termination } from './pgnExtras';
import { KNOWN_TRAPS, matchTrap } from './traps';

export { buildGameFacts } from './facts';
export { classifyPawnStructure, classifyGameStructure, STRUCTURES } from './pawnStructure';

type Side = 'w' | 'b';

export interface Tally {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  /** Score of the scouted player in percent: (W + ½D) / N. */
  score: number;
}

export interface OpeningStat extends Tally {
  name: string;
  side: Side;
  lowSample: boolean;
  variations: Array<{ name: string; games: number; score: number }>;
}

export interface MoveShare extends Tally {
  san: string;
  share: number;
}

export interface OpeningErrorStat {
  side: Side;
  /** SAN moves from the start to the position before the error. */
  line: string[];
  san: string;
  count: number;
  /** Times this position was reached by the scouted player. */
  reached: number;
  avgLoss: number | null;
  score: number;
  kind: 'eval' | 'result';
  moveNumber: number;
}

export interface StructureStat extends Tally {
  id: StructureId;
  name: string;
  role: 'with' | 'against' | 'neutral';
  lowSample: boolean;
  via: Array<{ name: string; games: number }>;
  /** Plan for the user (the side facing the scouted player). */
  plan: string;
}

export interface BucketStat extends Tally {
  label: string;
}

export interface PsychologyStats {
  terminations: { wins: Partial<Record<Termination, number>>; losses: Partial<Record<Termination, number>>; draws: Partial<Record<Termination, number>> };
  flagRate: number | null;
  winsOnTimeRate: number | null;
  lostOnTimeNotWorse: number;
  resignationRate: number | null;
  avgResignMove: number | null;
  mateLossRate: number | null;
  abandonRate: number | null;
  maxLossStreak: number;
  maxWinStreak: number;
  tilt: { postLoss: Tally; postWin: Tally; tiltScore: number | null };
  session: { early: Tally; late: Tally };
  byLength: BucketStat[];
  byRatingGap: BucketStat[];
  byTimeOfDay: BucketStat[];
  drawRate: number;
  shortDraws: number;
}

export interface TimeStats {
  games: number;
  avgOpeningTimeShare: number | null;
  timeTroubleRate: number;
  timeTroubleScore: Tally;
  noTimeTroubleScore: Tally;
  avgTimeTroubleMove: number | null;
  avgMoveSeconds: Record<Phase, number | null>;
  errorsInTimeTroubleShare: number | null;
}

export interface MistakeStats {
  games: number;
  perPhase: Record<Phase, { moves: number; mistakes: number; blunders: number; per10: number | null }>;
  weakestPhase: Phase | null;
  firstMistakeMove: number | null;
  clutch: { winning: number | null; level: number | null; losing: number | null };
  conversion: { chances: number; converted: number; rate: number | null };
  comeback: { chances: number; saved: number; rate: number | null };
  avgAccuracy: number | null;
  worstMoves: Array<{ gameId: string; url: string | null; moveNumber: number; san: string; loss: number; severity: Severity }>;
}

export interface EndgameStats {
  reached: Tally;
  notReached: Tally;
  byType: Array<Tally & { type: EndgameType; label: string }>;
  up: Tally;
  equal: Tally;
  down: Tally;
}

export interface TrapStats {
  fallen: Array<{ id: string; name: string; count: number; gameIds: string[] }>;
  set: Array<{ id: string; name: string; count: number }>;
  earlyLosses: Array<{ gameId: string; url: string | null; opening: string; moves: number; termination: Termination; side: Side }>;
  earlyWins: number;
}

export interface RivalStat extends Tally {
  name: string;
}

export interface RivalStats {
  nemesis: RivalStat[];
  prey: RivalStat[];
  headToHead: (Tally & { games: number; list: Array<{ id: string; url: string | null; result: string; side: Side; playedAt: string }> }) | null;
}

export interface PredictabilityStats {
  score: number | null;
  signals: Array<{ id: string; label: string; value: number | null }>;
}

export interface TargetLine {
  /** Colour the scouted player has in this line. */
  opponentSide: Side;
  moves: Array<{ fromFen: string; toFen: string; san: string; uci: string }>;
  /** Games of theirs that followed the full line. */
  games: number;
  /** Their score in those games (percent). */
  score: number | null;
  note: string;
}

export type PlanTone = 'exploit' | 'avoid' | 'warn' | 'info';

export interface PlanItem {
  id: string;
  priority: number;
  tone: PlanTone;
  title: string;
  detail: string;
  evidence: string;
}

export interface OpponentDossier {
  username: string;
  platform: OpponentPlatform;
  overall: Tally;
  sides: Record<Side, Tally>;
  dateRange: { from: string; to: string } | null;
  latestRating: number | null;
  minGames: number;
  openings: {
    exploit: Record<Side, OpeningStat[]>;
    avoid: Record<Side, OpeningStat[]>;
    all: Record<Side, OpeningStat[]>;
    asWhiteFirstMoves: MoveShare[];
    asBlackReplies: Array<{ first: string; faced: number; replies: MoveShare[] }>;
    avgBookDepth: Record<Side, number | null>;
    leftBookByThem: Tally;
    leftBookByOther: Tally;
  };
  openingErrors: OpeningErrorStat[];
  structures: { list: StructureStat[]; weakest: StructureStat[]; strongest: StructureStat[]; classified: number };
  psychology: PsychologyStats;
  time: TimeStats | null;
  mistakes: MistakeStats | null;
  endgames: EndgameStats;
  traps: TrapStats;
  rivals: RivalStats;
  predictability: PredictabilityStats;
  targetLines: Record<Side, TargetLine[]>;
  plan: PlanItem[];
  /** Games that still lack evaluations (candidates for an engine scan). */
  gamesWithoutEvals: number;
}

export interface DossierOptions {
  minGames?: number;
  /** The user's own username on the same platform, for head-to-head. */
  userName?: string;
}

const LOW_SAMPLE = 6;

const pct = (n: number, d: number): number | null => (d > 0 ? Math.round((n / d) * 1000) / 10 : null);

export function tally(facts: GameFacts[]): Tally {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  for (const f of facts) {
    if (f.score === 1) wins++;
    else if (f.score === 0.5) draws++;
    else losses++;
  }
  const games = facts.length;
  return { games, wins, draws, losses, score: games ? Math.round(((wins + draws / 2) / games) * 1000) / 10 : 0 };
}

/**
 * Score (0–100) pulled toward `prior` by `k` imaginary games, so that 2 games at 0 % do not outrank
 * 12 games at 20 %. Used only to order lists; the raw score is what is shown.
 */
export function shrunkScore(t: Pick<Tally, 'games' | 'wins' | 'draws'>, prior: number, k = 4): number {
  const points = t.wins + t.draws / 2;
  return ((points + (k * prior) / 100) / (t.games + k)) * 100;
}

function groupBy<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    const list = map.get(k);
    if (list) list.push(it);
    else map.set(k, [it]);
  }
  return map;
}

const median = (values: number[]): number | null => {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

const mean = (values: number[]): number | null =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

const sideName = (s: Side) => (s === 'w' ? 'White' : 'Black');

/** Formats SAN moves with move numbers, e.g. "1.e4 c5 2.Nf3"; `startPly` is the ply of the first move. */
export function formatLine(sans: string[], startPly = 0): string {
  return sans
    .map((san, i) => {
      const ply = startPly + i;
      if (ply % 2 === 0) return `${ply / 2 + 1}.${san}`;
      return i === 0 ? `${Math.floor(ply / 2) + 1}...${san}` : san;
    })
    .join(' ');
}

// ── Openings ─────────────────────────────────────────────────────────────────

function openingSection(facts: GameFacts[], minGames: number): OpponentDossier['openings'] {
  const all: Record<Side, OpeningStat[]> = { w: [], b: [] };
  for (const side of ['w', 'b'] as const) {
    const mine = facts.filter((f) => f.side === side);
    for (const [name, list] of groupBy(mine, (f) => f.family)) {
      const variations = [...groupBy(list, (f) => f.opening)]
        .map(([vName, vList]) => ({ name: vName, games: vList.length, score: tally(vList).score }))
        .sort((a, b) => b.games - a.games)
        .slice(0, 4);
      all[side].push({ ...tally(list), name, side, lowSample: list.length < LOW_SAMPLE, variations });
    }
    all[side].sort((a, b) => b.games - a.games);
  }

  const exploit: Record<Side, OpeningStat[]> = { w: [], b: [] };
  const avoid: Record<Side, OpeningStat[]> = { w: [], b: [] };
  for (const side of ['w', 'b'] as const) {
    const eligible = all[side].filter((o) => o.games >= minGames);
    const prior = tally(facts.filter((f) => f.side === side)).score;
    const sh = (o: OpeningStat) => shrunkScore(o, prior);
    exploit[side] = eligible
      .filter((o) => o.score < 50)
      .sort((a, b) => sh(a) - sh(b) || b.games - a.games)
      .slice(0, 5);
    avoid[side] = eligible
      .filter((o) => o.score >= 55)
      .sort((a, b) => sh(b) - sh(a) || b.games - a.games)
      .slice(0, 5);
  }

  const shares = (list: GameFacts[], plyIdx: number): MoveShare[] => {
    const withMove = list.filter((f) => f.sans.length > plyIdx);
    return [...groupBy(withMove, (f) => f.sans[plyIdx])]
      .map(([san, l]) => ({ san, share: Math.round((l.length / Math.max(1, withMove.length)) * 100), ...tally(l) }))
      .sort((a, b) => b.games - a.games);
  };

  const asWhite = facts.filter((f) => f.side === 'w');
  const asBlack = facts.filter((f) => f.side === 'b');
  const asBlackReplies = [...groupBy(asBlack.filter((f) => f.sans.length > 1), (f) => f.sans[0])]
    .map(([first, list]) => ({ first, faced: list.length, replies: shares(list, 1).slice(0, 4) }))
    .sort((a, b) => b.faced - a.faced)
    .slice(0, 4);

  const depth = (side: Side) => mean(facts.filter((f) => f.side === side).map((f) => f.bookDepth));

  return {
    exploit,
    avoid,
    all,
    asWhiteFirstMoves: shares(asWhite, 0).slice(0, 5),
    asBlackReplies,
    avgBookDepth: { w: depth('w'), b: depth('b') },
    leftBookByThem: tally(facts.filter((f) => f.leftBookBy === 'scouted')),
    leftBookByOther: tally(facts.filter((f) => f.leftBookBy === 'other')),
  };
}

// ── Repeated opening errors ──────────────────────────────────────────────────

function openingErrorSection(facts: GameFacts[]): OpeningErrorStat[] {
  type Acc = { side: Side; line: string[]; san: string; ply: number; count: number; losses: number[]; scores: number[] };
  const reached = new Map<string, number>();
  const evalErrors = new Map<string, Acc>();
  const resultMoves = new Map<string, Acc>();

  for (const f of facts) {
    const seen = new Set<string>();
    for (let i = 0; i < Math.min(24, f.plies); i++) {
      const own = f.side === 'w' ? i % 2 === 0 : i % 2 === 1;
      if (!own) continue;
      const step = f.game.moves[i];
      const posKey = `${f.side}|${step.beforeFen4}`;
      if (seen.has(posKey)) continue;
      seen.add(posKey);
      reached.set(posKey, (reached.get(posKey) ?? 0) + 1);
      const key = `${posKey}|${step.san}`;
      const acc =
        resultMoves.get(key) ?? { side: f.side, line: f.sans.slice(0, i), san: step.san, ply: i, count: 0, losses: [], scores: [] };
      acc.count++;
      acc.scores.push(f.score);
      resultMoves.set(key, acc);
    }
    for (const e of f.evals?.errors ?? []) {
      if (e.ply >= 24 || e.severity === 'inaccuracy') continue;
      const key = `${f.side}|${e.beforeFen4}|${e.san}`;
      const acc =
        evalErrors.get(key) ?? { side: f.side, line: f.sans.slice(0, e.ply), san: e.san, ply: e.ply, count: 0, losses: [], scores: [] };
      acc.count++;
      acc.losses.push(e.loss);
      acc.scores.push(f.score);
      evalErrors.set(key, acc);
    }
  }

  const out: OpeningErrorStat[] = [];
  const pushAcc = (key: string, acc: Acc, kind: 'eval' | 'result') => {
    const posKey = key.split('|').slice(0, 2).join('|');
    out.push({
      side: acc.side,
      line: acc.line,
      san: acc.san,
      count: acc.count,
      reached: reached.get(posKey) ?? acc.count,
      avgLoss: acc.losses.length ? Math.round(mean(acc.losses)! * 10) / 10 : null,
      score: Math.round(((mean(acc.scores) ?? 0) * 1000)) / 10,
      kind,
      moveNumber: Math.floor(acc.ply / 2) + 1,
    });
  };
  for (const [key, acc] of evalErrors) if (acc.count >= 2) pushAcc(key, acc, 'eval');
  for (const [key, acc] of resultMoves) {
    if (acc.count < 3 || evalErrors.has(key)) continue;
    const score = (mean(acc.scores) ?? 1) * 100;
    if (score <= 30) pushAcc(key, acc, 'result');
  }
  return out
    .sort((a, b) => (a.kind === b.kind ? b.count - a.count || a.score - b.score : a.kind === 'eval' ? -1 : 1))
    .slice(0, 12);
}

// ── Pawn structures ──────────────────────────────────────────────────────────

function structureSection(facts: GameFacts[], minGames: number): OpponentDossier['structures'] {
  const classified = facts.filter((f) => f.structure.id !== 'other');
  const list: StructureStat[] = [...groupBy(classified, (f) => `${f.structure.id}|${f.structureRole}`)].map(([key, l]) => {
    const [id, role] = key.split('|') as [StructureId, StructureStat['role']];
    const info = STRUCTURES[id];
    const via = [...groupBy(l, (f) => f.opening)]
      .map(([name, v]) => ({ name, games: v.length }))
      .sort((a, b) => b.games - a.games)
      .slice(0, 3);
    return {
      ...tally(l),
      id,
      name: info.name,
      role,
      lowSample: l.length < LOW_SAMPLE,
      via,
      // Plan for the user: if the scouted player owns the structure, the user plays against it.
      plan: role === 'with' ? info.planAgainst : info.planWith,
    };
  });
  list.sort((a, b) => b.games - a.games);
  const eligible = list.filter((s) => s.games >= minGames);
  const prior = tally(facts).score;
  const sh = (x: StructureStat) => shrunkScore(x, prior);
  return {
    list,
    weakest: eligible.filter((s) => s.score <= 45).sort((a, b) => sh(a) - sh(b)).slice(0, 4),
    strongest: eligible.filter((s) => s.score >= 60).sort((a, b) => sh(b) - sh(a)).slice(0, 4),
    classified: classified.length,
  };
}

// ── Psychology ───────────────────────────────────────────────────────────────

const TWO_HOURS = 2 * 3600 * 1000;
const SESSION_GAP = 45 * 60 * 1000;

/** Exact start time of a game (from the PGN or the platform), or null when only the date is known. */
const exactStart = (f: GameFacts): number | null => (typeof f.game.startedAt === 'number' ? f.game.startedAt : null);

function psychologySection(facts: GameFacts[]): PsychologyStats {
  // Chronological order; games known only by date go by that date, and never count as "right after" another.
  const sorted = [...facts].sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0) || (exactStart(a) ?? 0) - (exactStart(b) ?? 0));
  const wins = facts.filter((f) => f.score === 1);
  const losses = facts.filter((f) => f.score === 0);
  const draws = facts.filter((f) => f.score === 0.5);
  const count = (list: GameFacts[]) => {
    const out: Partial<Record<Termination, number>> = {};
    for (const f of list) out[f.termination] = (out[f.termination] ?? 0) + 1;
    return out;
  };
  const termLosses = count(losses);

  let maxLossStreak = 0;
  let maxWinStreak = 0;
  let curL = 0;
  let curW = 0;
  const postLoss: GameFacts[] = [];
  const postWin: GameFacts[] = [];
  const early: GameFacts[] = [];
  const late: GameFacts[] = [];
  let sessionIndex = 0;
  for (let i = 0; i < sorted.length; i++) {
    const f = sorted[i];
    curL = f.score === 0 ? curL + 1 : 0;
    curW = f.score === 1 ? curW + 1 : 0;
    maxLossStreak = Math.max(maxLossStreak, curL);
    maxWinStreak = Math.max(maxWinStreak, curW);
    const prev = sorted[i - 1];
    const a = prev ? exactStart(prev) : null;
    const b = exactStart(f);
    const gap = a !== null && b !== null ? b - a : null;
    if (prev && gap !== null && gap <= TWO_HOURS) {
      if (prev.score === 0) postLoss.push(f);
      if (prev.score === 1) postWin.push(f);
    }
    sessionIndex = prev && gap !== null && gap <= SESSION_GAP ? sessionIndex + 1 : 1;
    (sessionIndex <= 3 ? early : late).push(f);
  }

  const overall = tally(facts);
  const postLossTally = tally(postLoss);
  const tiltScore =
    postLossTally.games >= 5
      ? Math.max(0, Math.min(100, Math.round(50 + 2 * (overall.score - postLossTally.score))))
      : null;

  const resigns = losses.filter((f) => f.termination === 'resign');
  const onTimeLosses = losses.filter((f) => f.termination === 'timeout');
  const lostOnTimeNotWorse = onTimeLosses.filter((f) => f.evals?.finalWin !== null && f.evals?.finalWin !== undefined && f.evals.finalWin >= 40).length;

  const bucket = (label: string, list: GameFacts[]): BucketStat => ({ label, ...tally(list) });
  const byLength = [
    bucket('Up to 30 moves', facts.filter((f) => f.fullMoves <= 30)),
    bucket('31-60 moves', facts.filter((f) => f.fullMoves > 30 && f.fullMoves <= 60)),
    bucket('Over 60 moves', facts.filter((f) => f.fullMoves > 60)),
  ];
  const rated = facts.filter((f) => f.game.rating !== null && f.game.otherRating !== null && f.game.otherRating !== undefined);
  const gap = (f: GameFacts) => (f.game.otherRating ?? 0) - (f.game.rating ?? 0);
  const byRatingGap = [
    bucket('Vs 100+ higher', rated.filter((f) => gap(f) >= 100)),
    bucket('Vs similar', rated.filter((f) => Math.abs(gap(f)) < 100)),
    bucket('Vs 100+ lower', rated.filter((f) => gap(f) <= -100)),
  ];
  const timed = facts.filter((f) => exactStart(f) !== null);
  const hour = (f: GameFacts) => new Date(exactStart(f)!).getHours();
  const byTimeOfDay = [
    bucket('Night (0-6h)', timed.filter((f) => hour(f) < 6)),
    bucket('Morning (6-12h)', timed.filter((f) => hour(f) >= 6 && hour(f) < 12)),
    bucket('Afternoon (12-18h)', timed.filter((f) => hour(f) >= 12 && hour(f) < 18)),
    bucket('Evening (18-24h)', timed.filter((f) => hour(f) >= 18)),
  ];

  return {
    terminations: { wins: count(wins), losses: termLosses, draws: count(draws) },
    flagRate: pct(onTimeLosses.length, losses.length),
    winsOnTimeRate: pct(wins.filter((f) => f.termination === 'timeout').length, wins.length),
    lostOnTimeNotWorse,
    resignationRate: pct(resigns.length, losses.length),
    avgResignMove: resigns.length ? Math.round(mean(resigns.map((f) => f.fullMoves))!) : null,
    mateLossRate: pct(termLosses.checkmate ?? 0, losses.length),
    abandonRate: pct(termLosses.abandoned ?? 0, losses.length),
    maxLossStreak,
    maxWinStreak,
    tilt: { postLoss: postLossTally, postWin: tally(postWin), tiltScore },
    session: { early: tally(early), late: tally(late) },
    byLength,
    byRatingGap,
    byTimeOfDay,
    drawRate: pct(draws.length, facts.length) ?? 0,
    shortDraws: draws.filter((f) => f.termination === 'agreement' && f.fullMoves <= 25).length,
  };
}

// ── Clock ────────────────────────────────────────────────────────────────────

function timeSection(facts: GameFacts[]): TimeStats | null {
  const timed = facts.filter((f) => f.clock);
  if (timed.length === 0) return null;
  const trouble = timed.filter((f) => f.clock!.timeTroublePly !== null);
  const avgPhase = (p: Phase) => {
    const v = timed.map((f) => f.clock!.avgMoveSeconds[p]).filter((x): x is number => x !== null);
    const m = mean(v);
    return m === null ? null : Math.round(m * 10) / 10;
  };
  let errs = 0;
  let errsInTrouble = 0;
  for (const f of timed) {
    for (const e of f.evals?.errors ?? []) {
      if (e.severity === 'inaccuracy' || e.clockAfter === null) continue;
      errs++;
      if (e.clockAfter < f.clock!.threshold) errsInTrouble++;
    }
  }
  const shares = timed.map((f) => f.clock!.openingTimeShare).filter((x): x is number => x !== null);
  const ttMoves = trouble.map((f) => Math.floor(f.clock!.timeTroublePly! / 2) + 1);
  return {
    games: timed.length,
    avgOpeningTimeShare: shares.length ? Math.round(mean(shares)! * 1000) / 10 : null,
    timeTroubleRate: pct(trouble.length, timed.length) ?? 0,
    timeTroubleScore: tally(trouble),
    noTimeTroubleScore: tally(timed.filter((f) => f.clock!.timeTroublePly === null)),
    avgTimeTroubleMove: ttMoves.length ? Math.round(mean(ttMoves)!) : null,
    avgMoveSeconds: { opening: avgPhase('opening'), middlegame: avgPhase('middlegame'), endgame: avgPhase('endgame') },
    errorsInTimeTroubleShare: errs >= 5 ? pct(errsInTrouble, errs) : null,
  };
}

// ── Mistakes ─────────────────────────────────────────────────────────────────

function mistakeSection(facts: GameFacts[]): MistakeStats | null {
  const withEvals = facts.filter((f) => f.evals);
  // Platform accuracy where given, else the Lichess formula on the evaluations.
  const accuracies = facts.map((f) => f.accuracy).filter((a): a is number => typeof a === 'number');
  if (withEvals.length === 0) {
    if (accuracies.length === 0) return null;
  }
  const phases: Phase[] = ['opening', 'middlegame', 'endgame'];
  const perPhase = {} as MistakeStats['perPhase'];
  for (const p of phases) {
    let moves = 0;
    let mistakes = 0;
    let blunders = 0;
    for (const f of withEvals) {
      moves += f.evals!.movesByPhase[p];
      for (const e of f.evals!.errors) {
        if (e.phase !== p) continue;
        if (e.severity === 'mistake') mistakes++;
        if (e.severity === 'blunder') blunders++;
      }
    }
    perPhase[p] = { moves, mistakes, blunders, per10: moves >= 20 ? Math.round(((mistakes + blunders) / moves) * 100) / 10 : null };
  }
  const ranked = phases.filter((p) => perPhase[p].per10 !== null).sort((a, b) => perPhase[b].per10! - perPhase[a].per10!);

  const firstMoves = withEvals
    .map((f) => f.evals!.errors.find((e) => e.severity !== 'inaccuracy')?.moveNumber)
    .filter((n): n is number => typeof n === 'number');

  const stateRate = (k: 'winning' | 'level' | 'losing') => {
    let moves = 0;
    let errs = 0;
    for (const f of withEvals) {
      moves += f.evals!.movesByState[k];
      errs += f.evals!.errorsByState[k];
    }
    return moves >= 20 ? Math.round((errs / moves) * 1000) / 10 : null;
  };

  const chances = withEvals.filter((f) => f.evals!.maxWin >= 85);
  const converted = chances.filter((f) => f.score === 1).length;
  const bad = withEvals.filter((f) => f.evals!.minWin <= 15);
  const saved = bad.filter((f) => f.score > 0).length;

  const worstMoves = withEvals
    .flatMap((f) =>
      f.evals!.errors
        .filter((e) => e.severity === 'blunder')
        .map((e) => ({ gameId: f.game.id, url: f.game.url, moveNumber: e.moveNumber, san: e.san, loss: Math.round(e.loss), severity: e.severity }))
    )
    .sort((a, b) => b.loss - a.loss)
    .slice(0, 8);

  return {
    games: withEvals.length,
    perPhase,
    weakestPhase: ranked[0] ?? null,
    firstMistakeMove: median(firstMoves),
    clutch: { winning: stateRate('winning'), level: stateRate('level'), losing: stateRate('losing') },
    conversion: { chances: chances.length, converted, rate: pct(converted, chances.length) },
    comeback: { chances: bad.length, saved, rate: pct(saved, bad.length) },
    avgAccuracy: accuracies.length ? Math.round(mean(accuracies)! * 10) / 10 : null,
    worstMoves,
  };
}

// ── Endgames ─────────────────────────────────────────────────────────────────

const ENDGAME_LABEL: Record<EndgameType, string> = {
  pawn: 'Pawn endings',
  rook: 'Rook endings',
  minor: 'Minor-piece endings',
  'rook-minor': 'Rook + minor piece',
  queen: 'Queen endings',
  'queen-other': 'Queen + other pieces',
};

function endgameSection(facts: GameFacts[]): EndgameStats {
  const reached = facts.filter((f) => f.endgame);
  const byType = [...groupBy(reached, (f) => f.endgame!.type)]
    .map(([type, l]) => ({ type: type as EndgameType, label: ENDGAME_LABEL[type as EndgameType], ...tally(l) }))
    .sort((a, b) => b.games - a.games);
  return {
    reached: tally(reached),
    notReached: tally(facts.filter((f) => !f.endgame)),
    byType,
    up: tally(reached.filter((f) => f.endgame!.balance >= 2)),
    equal: tally(reached.filter((f) => Math.abs(f.endgame!.balance) < 2)),
    down: tally(reached.filter((f) => f.endgame!.balance <= -2)),
  };
}

// ── Traps ────────────────────────────────────────────────────────────────────

function trapSection(facts: GameFacts[]): TrapStats {
  const fallen = new Map<string, { id: string; name: string; count: number; gameIds: string[] }>();
  const set = new Map<string, { id: string; name: string; count: number }>();
  for (const f of facts) {
    const trap = matchTrap(f.sans);
    if (!trap) continue;
    if (trap.victim === f.side && f.score === 0) {
      const cur = fallen.get(trap.name) ?? { id: trap.id, name: trap.name, count: 0, gameIds: [] };
      cur.count++;
      cur.gameIds.push(f.game.id);
      fallen.set(trap.name, cur);
    } else if (trap.victim !== f.side && f.score === 1) {
      const cur = set.get(trap.name) ?? { id: trap.id, name: trap.name, count: 0 };
      cur.count++;
      set.set(trap.name, cur);
    }
  }
  const early = facts.filter((f) => f.score === 0 && f.fullMoves <= 20 && f.termination !== 'abandoned' && f.termination !== 'timeout');
  return {
    fallen: [...fallen.values()].sort((a, b) => b.count - a.count),
    set: [...set.values()].sort((a, b) => b.count - a.count),
    earlyLosses: early.slice(0, 10).map((f) => ({
      gameId: f.game.id,
      url: f.game.url,
      opening: f.opening,
      moves: f.fullMoves,
      termination: f.termination,
      side: f.side,
    })),
    earlyWins: facts.filter((f) => f.score === 1 && f.fullMoves <= 20).length,
  };
}

// ── Rivals ───────────────────────────────────────────────────────────────────

/** Unregistered Lichess players all share one name; they are not one rival. */
export const isAnonymous = (name: string) => {
  const n = name.trim().toLowerCase();
  return n === '' || n === 'anonymous' || n === '?';
};

function rivalSection(facts: GameFacts[], userName?: string): RivalStats {
  const named = facts.filter((f) => !isAnonymous(f.game.otherPlayer));
  const groups = [...groupBy(named, (f) => f.game.otherPlayer.trim().toLowerCase())]
    .filter(([, l]) => l.length >= 3)
    .map(([, l]) => ({ name: l[0].game.otherPlayer, ...tally(l) }));
  const me = userName?.trim().toLowerCase();
  const h2hList = me ? named.filter((f) => f.game.otherPlayer.trim().toLowerCase() === me) : [];
  const sh = (g: Tally) => shrunkScore(g, 50);
  return {
    nemesis: groups.filter((g) => g.score < 50).sort((a, b) => sh(a) - sh(b) || b.games - a.games).slice(0, 5),
    prey: groups.filter((g) => g.score > 50).sort((a, b) => sh(b) - sh(a) || b.games - a.games).slice(0, 5),
    headToHead: me
      ? {
          ...tally(h2hList),
          list: h2hList.map((f) => ({
            id: f.game.id,
            url: f.game.url,
            result: f.game.result,
            side: f.side,
            playedAt: f.game.playedAt,
          })),
        }
      : null,
  };
}

// ── Predictability ───────────────────────────────────────────────────────────

function predictabilitySection(facts: GameFacts[], openings: OpponentDossier['openings']): PredictabilityStats {
  const topShare = (list: MoveShare[]) => (list.length ? list[0].share / 100 : null);
  const s1 = openings.asWhiteFirstMoves.reduce((n, m) => n + m.games, 0) >= 3 ? topShare(openings.asWhiteFirstMoves) : null;
  const mainReply = openings.asBlackReplies[0];
  const s2 = mainReply && mainReply.faced >= 3 ? topShare(mainReply.replies) : null;

  // Mean top-move share at their decision points in the first 10 plies, weighted by visits.
  const positions = new Map<string, Map<string, number>>();
  for (const f of facts) {
    for (let i = 0; i < Math.min(10, f.plies); i++) {
      const own = f.side === 'w' ? i % 2 === 0 : i % 2 === 1;
      if (!own) continue;
      const key = `${f.side}|${f.game.moves[i].beforeFen4}`;
      const m = positions.get(key) ?? new Map<string, number>();
      m.set(f.sans[i], (m.get(f.sans[i]) ?? 0) + 1);
      positions.set(key, m);
    }
  }
  let weighted = 0;
  let visits = 0;
  for (const m of positions.values()) {
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    if (total < 2) continue;
    weighted += Math.max(...m.values());
    visits += total;
  }
  const s3 = visits >= 6 ? weighted / visits : null;

  const fams = [...openings.all.w, ...openings.all.b];
  const total = fams.reduce((n, o) => n + o.games, 0);
  let s4: number | null = null;
  if (total >= 5) {
    if (fams.length <= 1) s4 = 1;
    else {
      const h = -fams.reduce((acc, o) => {
        const p = o.games / total;
        return acc + p * Math.log(p);
      }, 0);
      s4 = 1 - h / Math.log(fams.length);
    }
  }
  const signals = [
    { id: 'first-move', label: 'Same first move as White', value: s1 },
    { id: 'main-reply', label: 'Same reply as Black', value: s2 },
    { id: 'decision-points', label: 'Repeats moves in the first 5 moves', value: s3 },
    { id: 'narrow-repertoire', label: 'Narrow opening choice', value: s4 },
  ].map((s) => ({ ...s, value: s.value === null ? null : Math.round(s.value * 100) }));
  const known = signals.map((s) => s.value).filter((v): v is number => v !== null);
  return { score: known.length >= 2 ? Math.round(mean(known)!) : null, signals };
}

// ── Target lines ─────────────────────────────────────────────────────────────

interface TreeMove {
  san: string;
  uci: string;
  fromFen: string;
  toFen: string;
  games: GameFacts[];
}

function targetLineSection(facts: GameFacts[], minGames: number): Record<Side, TargetLine[]> {
  const result: Record<Side, TargetLine[]> = { w: [], b: [] };
  const MAX_PLIES = 16;

  for (const side of ['w', 'b'] as const) {
    const games = facts.filter((f) => f.side === side);
    if (games.length < minGames) continue;
    const prior = tally(games).score;

    const movesAt = (pool: GameFacts[], ply: number): TreeMove[] => {
      const map = new Map<string, TreeMove>();
      for (const f of pool) {
        const step = f.game.moves[ply];
        if (!step) continue;
        const cur = map.get(step.san) ?? { san: step.san, uci: step.uci, fromFen: step.beforeFen, toFen: step.afterFen, games: [] };
        cur.games.push(f);
        map.set(step.san, cur);
      }
      return [...map.values()];
    };

    const build = (excludeFirstOwnChoice: string | null): TargetLine | null => {
      let pool = games;
      const moves: TargetLine['moves'] = [];
      let firstChoice: string | null = null;
      let chosenNote = '';
      for (let ply = 0; ply < MAX_PLIES; ply++) {
        const theirTurn = side === 'w' ? ply % 2 === 0 : ply % 2 === 1;
        const options = movesAt(pool, ply);
        if (options.length === 0) break;
        let pick: TreeMove | undefined;
        if (theirTurn) {
          pick = options.sort((a, b) => b.games.length - a.games.length)[0];
          if (pick.games.length < 2) break;
        } else {
          const candidates = options
            .filter((o) => o.games.length >= Math.max(2, Math.min(minGames, 3)))
            .filter((o) => !(firstChoice === null && excludeFirstOwnChoice === o.san))
            .sort((a, b) => shrunkScore(tally(a.games), prior) - shrunkScore(tally(b.games), prior) || b.games.length - a.games.length);
          pick = candidates[0];
          if (!pick) break;
          if (firstChoice === null) firstChoice = pick.san;
          const t = tally(pick.games);
          chosenNote = `After ${pick.san} they scored ${t.score}% in ${t.games} games`;
        }
        moves.push({ fromFen: pick.fromFen, toFen: pick.toFen, san: pick.san, uci: pick.uci });
        pool = pick.games;
      }
      // A line must contain at least one move of ours.
      if (firstChoice === null || moves.length < 2) return null;
      // Trim a trailing move of theirs-only tail? keep: shows their expected reply.
      const t = tally(pool);
      return {
        opponentSide: side,
        moves,
        games: t.games,
        score: t.games ? t.score : null,
        note: chosenNote,
      };
    };

    const first = build(null);
    if (first) {
      result[side].push(first);
      const firstOwn = first.moves.find((_, i) => (side === 'w' ? i % 2 === 1 : i % 2 === 0))?.san ?? null;
      const second = build(firstOwn);
      if (second && second.moves.map((m) => m.san).join(' ') !== first.moves.map((m) => m.san).join(' ')) {
        result[side].push(second);
      }
    }
  }
  return result;
}

// ── Game plan ────────────────────────────────────────────────────────────────

function gamePlan(d: Omit<OpponentDossier, 'plan'>): PlanItem[] {
  const plan: PlanItem[] = [];
  const add = (item: PlanItem) => plan.push(item);
  const n = (t: Tally) => `${t.games} games, ${t.wins}W ${t.draws}D ${t.losses}L, score ${t.score}%`;

  for (const side of ['w', 'b'] as const) {
    const weak = d.openings.exploit[side][0];
    if (weak) {
      add({
        id: `opening-exploit-${side}`,
        priority: Math.round(95 - weak.score / 2),
        tone: 'exploit',
        title: `When they have ${sideName(side)}: steer into the ${weak.name}`,
        detail: weak.variations[0] ? `Most played: ${weak.variations[0].name}.` : '',
        evidence: n(weak) + (weak.lowSample ? ' (small sample)' : ''),
      });
    }
    const strong = d.openings.avoid[side][0];
    if (strong) {
      add({
        id: `opening-avoid-${side}`,
        priority: 55,
        tone: 'avoid',
        title: `When they have ${sideName(side)}: avoid the ${strong.name}`,
        detail: 'Their best-scoring opening with this colour.',
        evidence: n(strong),
      });
    }
  }

  for (const err of d.openingErrors.slice(0, 2)) {
    const moveLabel = `${err.moveNumber}${err.side === 'w' ? '.' : '...'}${err.san}`;
    add({
      id: `opening-error-${err.side}-${err.line.join('')}-${err.san}`,
      priority: err.kind === 'eval' ? 88 : 72,
      tone: 'exploit',
      title: `They repeat ${moveLabel} in the same position`,
      detail: err.line.length
        ? `Prepare the punishment after ${formatLine(err.line)}.`
        : 'Prepare the punishment from move one.',
      evidence:
        err.kind === 'eval'
          ? `${err.count} of ${err.reached} times, losing ${err.avgLoss}% win chance on average`
          : `${err.count} games, they scored ${err.score}% after it`,
    });
  }

  const weakS = d.structures.weakest[0];
  if (weakS) {
    add({
      id: `structure-weak-${weakS.id}-${weakS.role}`,
      priority: Math.round(90 - weakS.score / 2),
      tone: 'exploit',
      title: `Aim for a ${weakS.name} structure${weakS.role === 'neutral' ? '' : weakS.role === 'with' ? ' where they own it' : ' against them'}`,
      detail: `${weakS.plan}${weakS.via[0] ? ` They usually get there via ${weakS.via[0].name}.` : ''}`,
      evidence: n(weakS),
    });
  }
  const strongS = d.structures.strongest[0];
  if (strongS) {
    add({
      id: `structure-strong-${strongS.id}-${strongS.role}`,
      priority: 50,
      tone: 'avoid',
      title: `Avoid the ${strongS.name} structure${strongS.role === 'neutral' ? '' : strongS.role === 'with' ? ' with them owning it' : ' against them'}`,
      detail: 'They handle it well.',
      evidence: n(strongS),
    });
  }

  if (d.traps.fallen.some((t) => t.count >= 2) || d.traps.fallen.length >= 2) {
    const t = d.traps.fallen[0];
    add({
      id: 'traps',
      priority: 80,
      tone: 'exploit',
      title: 'They fall for opening traps',
      detail: `Prepare tricky lines; e.g. ${t.name}.`,
      evidence: d.traps.fallen.map((x) => `${x.name} ×${x.count}`).join(', '),
    });
  }
  if (d.traps.earlyLosses.length >= 3) {
    add({
      id: 'early-collapse',
      priority: 62,
      tone: 'exploit',
      title: 'They collapse early in some games',
      detail: 'Sharp, forcing openings give them chances to go wrong before move 20.',
      evidence: `${d.traps.earlyLosses.length} losses within 20 moves`,
    });
  }

  const p = d.psychology;
  if (p.flagRate !== null && p.flagRate > 15) {
    add({
      id: 'flag',
      priority: 76,
      tone: 'exploit',
      title: 'Play on the clock: they lose on time',
      detail: 'Keep the position complex and move quickly in the late middlegame and endgame.',
      evidence: `${p.flagRate}% of their losses are on time${p.lostOnTimeNotWorse ? `, ${p.lostOnTimeNotWorse} while not worse` : ''}`,
    });
  }
  if (d.time && d.time.timeTroubleRate >= 30) {
    add({
      id: 'time-trouble',
      priority: 70,
      tone: 'exploit',
      title: 'They get into time trouble',
      detail: `Avoid simplifying; most time trouble starts around move ${d.time.avgTimeTroubleMove ?? '?'}.`,
      evidence: `${d.time.timeTroubleRate}% of games, score ${d.time.timeTroubleScore.score}% in them vs ${d.time.noTimeTroubleScore.score}% otherwise`,
    });
  }
  if (p.avgResignMove !== null && p.avgResignMove >= 1 && p.avgResignMove <= 34 && (p.resignationRate ?? 0) > 30) {
    add({
      id: 'early-resign',
      priority: 58,
      tone: 'exploit',
      title: 'They give up early',
      detail: 'A clear advantage in the middlegame is often enough; keep pressing.',
      evidence: `${p.resignationRate}% of losses by resignation, on average at move ${p.avgResignMove}`,
    });
  }
  if ((p.mateLossRate ?? 0) >= 40) {
    add({
      id: 'never-resign',
      priority: 40,
      tone: 'warn',
      title: 'They play on to the end',
      detail: 'Expect them to fight lost positions: convert carefully, watch for stalemate tricks.',
      evidence: `${p.mateLossRate}% of losses end in checkmate`,
    });
  }
  if (p.tilt.tiltScore !== null && p.tilt.tiltScore > 50) {
    add({
      id: 'tilt',
      priority: 72,
      tone: 'exploit',
      title: 'They tilt after a loss',
      detail: 'In a match or arena, the game after you beat them is your best chance.',
      evidence: `Score ${p.tilt.postLoss.score}% in ${p.tilt.postLoss.games} games after a loss vs ${d.overall.score}% overall`,
    });
  }
  if (p.maxLossStreak > 6) {
    add({
      id: 'loss-streak',
      priority: 48,
      tone: 'info',
      title: 'They keep playing while losing',
      detail: 'Long losing streaks: they do not stop when off form.',
      evidence: `Longest losing streak: ${p.maxLossStreak}`,
    });
  }
  if (p.session.late.games >= 5 && p.session.early.games >= 5 && p.session.late.score <= p.session.early.score - 12) {
    add({
      id: 'fatigue',
      priority: 50,
      tone: 'exploit',
      title: 'They fade late in a session',
      detail: 'Later games in a long session go worse for them.',
      evidence: `Games 1-3: ${p.session.early.score}%, game 4+: ${p.session.late.score}%`,
    });
  }
  const [shortG, , longG] = p.byLength;
  if (longG.games >= 5 && shortG.games >= 5) {
    if (longG.score <= shortG.score - 15) {
      add({
        id: 'long-games',
        priority: 64,
        tone: 'exploit',
        title: 'Make the game long',
        detail: 'They score much worse in long games: avoid early fireworks, grind.',
        evidence: `Over 60 moves: ${longG.score}% vs up to 30 moves: ${shortG.score}%`,
      });
    } else if (shortG.score <= longG.score - 15) {
      add({
        id: 'short-games',
        priority: 60,
        tone: 'exploit',
        title: 'Strike early',
        detail: 'They score worse in short, sharp games.',
        evidence: `Up to 30 moves: ${shortG.score}% vs over 60 moves: ${longG.score}%`,
      });
    }
  }
  const [vsHigher, , vsLower] = p.byRatingGap;
  if (vsLower.games >= 5 && vsLower.score < 60) {
    add({
      id: 'upset-prone',
      priority: 45,
      tone: 'info',
      title: 'They drop points to lower-rated players',
      detail: 'Rating gap matters less than usual against them.',
      evidence: `Score ${vsLower.score}% against 100+ lower rated (${vsLower.games} games)`,
    });
  }
  if (vsHigher.games >= 5 && vsHigher.score >= 50) {
    add({
      id: 'giant-killer',
      priority: 45,
      tone: 'warn',
      title: 'They perform well against stronger players',
      detail: 'Do not count on your rating edge.',
      evidence: `Score ${vsHigher.score}% against 100+ higher rated (${vsHigher.games} games)`,
    });
  }
  if (p.drawRate >= 25) {
    add({
      id: 'drawish',
      priority: 35,
      tone: 'info',
      title: 'They draw a lot',
      detail: 'If you need a win, avoid symmetrical and simplified positions.',
      evidence: `${p.drawRate}% draws${p.shortDraws ? `, ${p.shortDraws} short agreed draws` : ''}`,
    });
  }

  const e = d.endgames;
  if (e.reached.games >= 5) {
    if (e.reached.score <= 42) {
      add({
        id: 'endgames-weak',
        priority: 68,
        tone: 'exploit',
        title: 'Trade into an endgame',
        detail: 'Their endgame results are poor; simplify when level.',
        evidence: `Endgames: ${n(e.reached)}`,
      });
    } else if (e.reached.score >= 62) {
      add({
        id: 'endgames-strong',
        priority: 52,
        tone: 'avoid',
        title: 'Keep pieces on',
        detail: 'They are strong in endgames.',
        evidence: `Endgames: ${n(e.reached)}`,
      });
    }
    const worstType = e.byType.filter((t) => t.games >= 3).sort((a, b) => a.score - b.score)[0];
    if (worstType && worstType.score <= 40) {
      add({
        id: `endgame-type-${worstType.type}`,
        priority: 55,
        tone: 'exploit',
        title: `${worstType.label} are their weak spot`,
        detail: 'Aim for this ending when choosing exchanges.',
        evidence: n(worstType),
      });
    }
  }

  const m = d.mistakes;
  if (m && m.games >= 3) {
    if (m.weakestPhase) {
      const ph = m.perPhase[m.weakestPhase];
      add({
        id: 'weak-phase',
        priority: 66,
        tone: 'exploit',
        title: `Their weakest phase: the ${m.weakestPhase}`,
        detail: 'Keep the game going into that phase with tension on the board.',
        evidence: `${ph.per10} mistakes per 10 moves (${ph.mistakes} mistakes, ${ph.blunders} blunders)`,
      });
    }
    if (m.firstMistakeMove !== null) {
      add({
        id: 'critical-moment',
        priority: 54,
        tone: 'info',
        title: `Danger window around move ${Math.round(m.firstMistakeMove)}`,
        detail: 'Their first serious mistake usually comes here: set problems at this point.',
        evidence: `Median move of first mistake over ${m.games} analysed games`,
      });
    }
    if (m.conversion.rate !== null && m.conversion.chances >= 4 && m.conversion.rate < 65) {
      add({
        id: 'conversion',
        priority: 63,
        tone: 'exploit',
        title: 'Never give up when worse',
        detail: 'They often fail to convert winning positions.',
        evidence: `Won ${m.conversion.converted} of ${m.conversion.chances} clearly winning games (${m.conversion.rate}%)`,
      });
    }
    if (m.comeback.rate !== null && m.comeback.chances >= 4 && m.comeback.rate >= 40) {
      add({
        id: 'comeback',
        priority: 56,
        tone: 'warn',
        title: 'They defend stubbornly',
        detail: 'Losing positions are not lost for them: stay precise until the end.',
        evidence: `Avoided defeat in ${m.comeback.saved} of ${m.comeback.chances} clearly lost positions`,
      });
    }
    if (m.clutch.winning !== null && m.clutch.level !== null && m.clutch.winning > m.clutch.level * 1.4) {
      add({
        id: 'clutch-winning',
        priority: 52,
        tone: 'exploit',
        title: 'They get careless when winning',
        detail: 'Keep resources in the position when you are worse.',
        evidence: `${m.clutch.winning}% error rate when winning vs ${m.clutch.level}% when level`,
      });
    }
  }

  const pred = d.predictability.score;
  if (pred !== null && pred >= 65) {
    const line = d.targetLines.w[0] ?? d.targetLines.b[0];
    add({
      id: 'predictable',
      priority: 78,
      tone: 'exploit',
      title: 'Highly predictable: deep preparation pays off',
      detail: line ? `Target line: ${formatLine(line.moves.map((x) => x.san))}` : 'They repeat their openings.',
      evidence: `Predictability ${pred}/100`,
    });
  } else if (pred !== null && pred <= 30) {
    add({
      id: 'unpredictable',
      priority: 40,
      tone: 'info',
      title: 'Wide repertoire',
      detail: 'Prepare structures and plans rather than exact lines.',
      evidence: `Predictability ${pred}/100`,
    });
  }

  return plan.sort((a, b) => b.priority - a.priority);
}

// ── Entry point ──────────────────────────────────────────────────────────────

export function buildDossier(
  games: OpponentGameSummary[],
  meta: { username: string; platform: OpponentPlatform; latestRating?: number | null },
  options: DossierOptions = {}
): OpponentDossier {
  const minGames = Math.max(2, options.minGames ?? 3);
  const facts = games.map(buildGameFacts);
  const dates = games.map((g) => g.playedAt).filter(Boolean).sort();
  const openings = openingSection(facts, minGames);

  const base: Omit<OpponentDossier, 'plan'> = {
    username: meta.username,
    platform: meta.platform,
    overall: tally(facts),
    sides: { w: tally(facts.filter((f) => f.side === 'w')), b: tally(facts.filter((f) => f.side === 'b')) },
    dateRange: dates.length ? { from: dates[0], to: dates[dates.length - 1] } : null,
    latestRating: meta.latestRating ?? null,
    minGames,
    openings,
    openingErrors: openingErrorSection(facts),
    structures: structureSection(facts, minGames),
    psychology: psychologySection(facts),
    time: timeSection(facts),
    mistakes: mistakeSection(facts),
    endgames: endgameSection(facts),
    traps: trapSection(facts),
    rivals: rivalSection(facts, options.userName),
    predictability: predictabilitySection(facts, openings),
    targetLines: targetLineSection(facts, minGames),
    gamesWithoutEvals: facts.filter((f) => !f.evals).length,
  };
  return { ...base, plan: gamePlan(base) };
}

export { KNOWN_TRAPS };

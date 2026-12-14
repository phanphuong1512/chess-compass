import { englishT, tk, type Translator } from '@/lib/i18n';
import type { OpponentGameSummary, OpponentPlatform } from '@/lib/chess/opponentScout';
import { timeClassOf, TIME_CLASSES, type TimeClass } from '@/lib/chess/scoutFilters';
import { buildGameFacts, type GameFacts, type Phase } from './facts';
import { isAnonymous, tally, type OpponentDossier, type Tally } from './index';
import { matchTrap } from './traps';
import { LONG_LOSS_STREAK, MIN_CHANCES, reliableFlagRate, resignsEarly, TILT_MIN_GAMES, TILT_SCORE_HIGH, TILT_SCORE_MODERATE, fades, sessionFade, shakesOffLosses, tilts } from './rules';
import { phaseOfPly } from '@/lib/chess/lichessModel';

/**
 * Figures for the Scout report page that the dossier does not already hold.
 * Pure: every number is derived from the downloaded games, nothing is invented.
 */

type Side = 'w' | 'b';

const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const round = (v: number) => Math.round(v);
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const timeOf = (g: OpponentGameSummary) => {
  const t = g.startedAt ?? Date.parse(g.playedAt);
  return Number.isNaN(t) ? 0 : t;
};

export function newestFirst(games: OpponentGameSummary[]): OpponentGameSummary[] {
  return [...games].sort((a, b) => timeOf(b) - timeOf(a));
}

export function factsFor(games: OpponentGameSummary[]): GameFacts[] {
  return games.map((g) => buildGameFacts(g));
}

// ── Player card ──────────────────────────────────────────────────────────────

export type CardDimId = 'atk' | 'def' | 'time' | 'mind';

export interface CardDim {
  id: CardDimId;
  label: string;
  /** 0–100, higher is better for the scouted player; null when the games cannot tell. */
  value: number | null;
  /** How the number was derived, for the tooltip. */
  basis: string;
}

export interface Archetype {
  id: string;
  name: string;
  /** What the style means when you play them. */
  note: string;
}

export interface PlayerCard {
  overall: number | null;
  dims: CardDim[];
  archetype: Archetype;
  ratings: Array<{ cls: TimeClass; label: string; rating: number | null; games: number }>;
  /** Time class with the most games, for highlighting. */
  mainClass: TimeClass | null;
  last10: Tally;
  record: Tally;
}

function eloAnchor(rating: number | null, platform?: OpponentPlatform): number | null {
  if (rating === null) return null;
  const eff = platform === 'lichess' ? rating - 200 : rating;
  return clamp(24 + (eff - 400) * 0.03);
}

function blendWithElo(raw: number, anchor: number | null, rawWeight: number): number {
  if (anchor === null) return clamp(raw);
  return clamp(anchor * (1 - rawWeight) + raw * rawWeight);
}

export function playerCard(games: OpponentGameSummary[], d: OpponentDossier, facts: GameFacts[] = factsFor(games), t: Translator = englishT): PlayerCard {
  const sorted = newestFirst(games);
  const m = d.mistakes;
  const p = d.psychology;

  const byClass = new Map<TimeClass, OpponentGameSummary[]>();
  for (const g of sorted) {
    const c = timeClassOf(g.timeControl);
    byClass.set(c, [...(byClass.get(c) ?? []), g]);
  }
  const ratings = TIME_CLASSES.filter((tc) => byClass.has(tc.id)).map((tc) => {
    const list = byClass.get(tc.id)!;
    // Newest rated game first (casual games keep an older rating on some platforms), after-game rating when known.
    const pick = list.find((g) => g.rating && g.rated !== false) ?? list.find((g) => g.rating);
    return { cls: tc.id, label: tc.label, rating: pick ? pick.ratingAfter ?? pick.rating : null, games: list.length };
  });
  const mainClass = ratings.slice().sort((a, b) => b.games - a.games)[0]?.cls ?? null;
  const primaryRating =
    ratings.find((r) => r.cls === mainClass)?.rating ??
    ratings.find((r) => r.rating !== null)?.rating ??
    d.latestRating ??
    null;
  const anchor = eloAnchor(primaryRating, d.platform);

  // Attack: turning advantages into wins, else how quickly games are won, calibrated with Elo strength.
  const quickWins = facts.filter((f) => f.score === 1 && f.fullMoves <= 30).length;
  const wins = facts.filter((f) => f.score === 1).length;
  const atk =
    m && m.conversion.chances >= MIN_CHANCES && m.conversion.rate !== null
      ? { v: blendWithElo(m.conversion.rate, anchor, 0.45), basis: t('Converts {a} of {b} winning positions', { a: m.conversion.converted, b: m.conversion.chances }) }
      : wins >= 5
      ? { v: blendWithElo(clamp(35 + (quickWins / wins) * 85), anchor, 0.45), basis: t('{a} of {b} wins inside 30 moves', { a: quickWins, b: wins }) }
      : null;

  // Defence: saving bad positions, else non-loss solidity paired with avoiding quick collapses.
  const quickLosses = facts.filter((f) => f.score === 0 && f.fullMoves > 0 && f.fullMoves <= 25).length;
  const nonLossRate = d.overall.games >= 5 ? ((d.overall.wins + d.overall.draws) / d.overall.games) * 100 : null;
  const quickLossRate = d.overall.games >= 5 ? (quickLosses / d.overall.games) * 100 : 0;
  const def =
    m && m.comeback.chances >= MIN_CHANCES && m.comeback.rate !== null
      ? { v: blendWithElo(clamp(m.comeback.rate * 2), anchor, 0.45), basis: t('Saves {a} of {b} lost positions', { a: m.comeback.saved, b: m.comeback.chances }) }
      : nonLossRate !== null
      ? { v: blendWithElo(clamp(40 + nonLossRate * 0.5 + (100 - quickLossRate) * 0.25), anchor, 0.45), basis: t('Holds {n}% of games without losing', { n: round(nonLossRate) }) }
      : null;

  // Time: staying out of time trouble and not losing on the clock.
  const flagRate = reliableFlagRate(p);
  const time = d.time && d.time.games >= 5
    ? {
        v: blendWithElo(clamp(100 - d.time.timeTroubleRate - (flagRate ?? 0) * 0.5), anchor, 0.45),
        basis:
          flagRate !== null
            ? t('Time trouble in {n}% of games, {k}% of losses on time', { n: d.time.timeTroubleRate, k: flagRate })
            : t('Time trouble in {n}% of games', { n: d.time.timeTroubleRate }),
      }
    : null;

  // Mind: tilt resistance (post-loss drop + losing streak), calibrated with Elo.
  const postLossDrop = p.tilt.tiltScore !== null ? Math.max(0, d.overall.score - p.tilt.postLoss.score) : 0;
  const tiltPressure = clamp(postLossDrop * 2.2 + Math.max(0, p.maxLossStreak - 2) * 5);
  const mind =
    p.tilt.tiltScore !== null
      ? {
          v: blendWithElo(clamp(100 - tiltPressure), anchor, 0.45),
          basis: t('Tilt {n}/100, longest losing run {k}', { n: round(tiltPressure), k: p.maxLossStreak }),
        }
      : null;

  const dims: CardDim[] = [
    { id: 'atk', label: tk('ATK'), value: atk ? round(clamp(atk.v + 4)) : null, basis: atk?.basis ?? t('Not enough wins to judge') },
    { id: 'def', label: tk('DEF'), value: def ? round(clamp(def.v + 4)) : null, basis: def?.basis ?? t('Not enough bad positions to judge') },
    { id: 'time', label: tk('TIME'), value: time ? round(clamp(time.v + 4)) : null, basis: time?.basis ?? t('No clock data') },
    { id: 'mind', label: tk('MIND'), value: mind ? round(clamp(mind.v + 4)) : null, basis: mind?.basis ?? t('Too few consecutive games') },
  ];
  const known = dims.map((x) => x.value).filter((v): v is number => v !== null);
  const overall = known.length ? round(mean(known)!) : null;

  const factById = new Map(facts.map((f) => [f.game.id, f]));
  const last10 = tally(sorted.slice(0, 10).map((g) => factById.get(g.id)!).filter(Boolean));

  return { overall, dims, archetype: archetypeOf(dims), ratings, mainClass, last10, record: d.overall };
}

const ARCHETYPES: Record<string, Archetype> = {
  attacker: {
    id: 'attacker',
    name: tk('The Attacker'),
    note: tk('Wins by force but leaks when pushed back. Stay solid and let them overreach.'),
  },
  wall: {
    id: 'wall',
    name: tk('The Wall'),
    note: tk('Hard to break, slow to strike. Take the initiative early and keep it.'),
  },
  scrambler: {
    id: 'scrambler',
    name: tk('The Time Scrambler'),
    note: tk('Burns the clock and decides games in a scramble. Keep it complicated and play fast.'),
  },
  tilter: {
    id: 'tilter',
    name: tk('The Streak Player'),
    note: tk('Results swing with mood. A quick early win can snowball into a session.'),
  },
  clockwork: {
    id: 'clockwork',
    name: tk('The Clockwork'),
    note: tk('Steady and practical, rarely beats themselves. Prepare a concrete opening edge.'),
  },
  allrounder: {
    id: 'allrounder',
    name: tk('The All-rounder'),
    note: tk('No single weakness stands out. Look at the openings and the plan below.'),
  },
  unknown: {
    id: 'unknown',
    name: tk('Not enough games'),
    note: tk('Load a bigger sample for a style read.'),
  },
};

export function archetypeOf(dims: CardDim[]): Archetype {
  const v = (id: CardDimId) => dims.find((x) => x.id === id)?.value ?? null;
  const known = dims.filter((x) => x.value !== null);
  if (known.length < 2) return ARCHETYPES.unknown;
  const atk = v('atk');
  const def = v('def');
  const time = v('time');
  const mind = v('mind');
  if (time !== null && time < 45) return ARCHETYPES.scrambler;
  if (mind !== null && mind < 45) return ARCHETYPES.tilter;
  if (atk !== null && def !== null && atk - def >= 15) return ARCHETYPES.attacker;
  if (atk !== null && def !== null && def - atk >= 15) return ARCHETYPES.wall;
  if (known.every((x) => (x.value ?? 0) >= 65)) return ARCHETYPES.clockwork;
  return ARCHETYPES.allrounder;
}

// ── Openings by family ───────────────────────────────────────────────────────

export interface FamilyVariation extends Tally {
  name: string;
  eco: string | null;
  last: string | null;
}

export interface FamilyRow extends Tally {
  name: string;
  eco: string | null;
  last: string | null;
  /** Score minus the colour's average score, in points. */
  delta: number;
  /** Most common first moves of the family, up to 8 plies. */
  line: string[];
  variations: FamilyVariation[];
}

function ecoRange(codes: Array<string | null>): string | null {
  const list = [...new Set(codes.filter((c): c is string => !!c))].sort();
  if (list.length === 0) return null;
  return list.length === 1 ? list[0] : `${list[0]}–${list[list.length - 1]}`;
}

function commonLine(facts: GameFacts[], maxPly = 8): string[] {
  const line: string[] = [];
  let pool = facts;
  for (let i = 0; i < maxPly; i++) {
    const counts = new Map<string, number>();
    for (const f of pool) if (f.sans[i]) counts.set(f.sans[i], (counts.get(f.sans[i]) ?? 0) + 1);
    const top = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (!top || top[1] < Math.max(2, pool.length / 2)) break;
    line.push(top[0]);
    pool = pool.filter((f) => f.sans[i] === top[0]);
  }
  return line;
}

const lastOf = (facts: GameFacts[]) => {
  const t = Math.max(...facts.map((f) => timeOf(f.game)));
  return t > 0 ? new Date(t).toISOString() : null;
};

export function familyTable(facts: GameFacts[], side: Side): FamilyRow[] {
  const mine = facts.filter((f) => f.side === side);
  const avg = tally(mine).score;
  const groups = new Map<string, GameFacts[]>();
  for (const f of mine) groups.set(f.family, [...(groups.get(f.family) ?? []), f]);
  return [...groups]
    .map(([name, list]) => {
      const t = tally(list);
      const vars = new Map<string, GameFacts[]>();
      for (const f of list) vars.set(f.opening, [...(vars.get(f.opening) ?? []), f]);
      return {
        ...t,
        name,
        eco: ecoRange(list.map((f) => f.eco)),
        last: lastOf(list),
        delta: Math.round((t.score - avg) * 10) / 10,
        line: commonLine(list),
        variations: [...vars]
          .map(([vName, vl]) => ({ ...tally(vl), name: vName, eco: ecoRange(vl.map((f) => f.eco)), last: lastOf(vl) }))
          .sort((a, b) => b.games - a.games),
      };
    })
    .sort((a, b) => b.games - a.games);
}

// ── Rivals ───────────────────────────────────────────────────────────────────

export type FormMark = '1' | '½' | '0';

export interface RivalRow extends Tally {
  name: string;
  rating: number | null;
  /** The scouted player's latest rating in this pairing. */
  ownRating: number | null;
  last: string | null;
  /** Opening family played most often in this pairing. */
  opening: string | null;
  /** Most common time control, e.g. "Blitz 5+0". */
  mostly: string | null;
  /** Scouted player's results, newest first. */
  form: FormMark[];
  /** Current run from the newest game. */
  streak: { result: 'win' | 'draw' | 'loss'; count: number } | null;
  avgMoves: number | null;
  bySide: Record<Side, Tally>;
  gameIds: string[];
}

/** A timeControlLabel with its speed word translated, e.g. "Cờ chớp 5+0". */
export function translateTimeControl(label: string, t: Translator): string {
  const [speed, ...rest] = label.split(' ');
  return [t(speed), ...rest].join(' ');
}

/** "Blitz 5+0" from a game's clock, or just the speed when the clock is unknown. */
export function timeControlLabel(g: OpponentGameSummary): string {
  const cls = TIME_CLASSES.find((t) => t.id === timeClassOf(g.timeControl))?.label ?? tk('Game');
  const raw = (g.timeControl || '').trim();
  let initial = g.clockInitial ?? null;
  let inc = g.clockIncrement ?? null;
  if ((initial === null || inc === null) && /^\d+(\+\d+)?$/.test(raw)) {
    const [a, b] = raw.split('+');
    initial = Number(a);
    inc = Number(b ?? 0);
  }
  if (initial === null || inc === null || cls === 'Daily') return cls;
  const min = initial / 60;
  return `${cls} ${Number.isInteger(min) ? min : min.toFixed(1)}+${inc}`;
}

const mark = (f: GameFacts): FormMark => (f.score === 1 ? '1' : f.score === 0.5 ? '½' : '0');

export function rivalTable(facts: GameFacts[], minGames = 2): RivalRow[] {
  const groups = new Map<string, GameFacts[]>();
  for (const f of facts) {
    const key = f.game.otherPlayer.trim().toLowerCase();
    if (isAnonymous(key)) continue;
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  return [...groups.values()]
    .filter((l) => l.length >= minGames)
    .map((l) => {
      const newest = [...l].sort((a, b) => timeOf(b.game) - timeOf(a.game));
      const fam = new Map<string, number>();
      const tcs = new Map<string, number>();
      for (const f of l) {
        fam.set(f.family, (fam.get(f.family) ?? 0) + 1);
        const tc = timeControlLabel(f.game);
        tcs.set(tc, (tcs.get(tc) ?? 0) + 1);
      }
      const first = newest[0];
      let count = 0;
      while (count < newest.length && newest[count].score === first.score) count++;
      return {
        ...tally(l),
        name: first.game.otherPlayer,
        rating: newest.find((f) => f.game.otherRating)?.game.otherRating ?? null,
        ownRating: newest.find((f) => f.game.rating)?.game.rating ?? null,
        last: lastOf(l),
        opening: [...fam].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
        mostly: [...tcs].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
        form: newest.map(mark),
        streak: { result: first.score === 1 ? 'win' : first.score === 0.5 ? 'draw' : 'loss', count },
        avgMoves: Math.round(mean(l.map((f) => f.fullMoves)) ?? 0) || null,
        bySide: { w: tally(l.filter((f) => f.side === 'w')), b: tally(l.filter((f) => f.side === 'b')) },
        gameIds: newest.map((f) => f.game.id),
      } satisfies RivalRow;
    })
    .sort((a, b) => b.games - a.games || a.score - b.score);
}

/** Worst pairing (nemesis) and best pairing (prey) among rivals met at least `minGames` times. */
export function nemesisAndPrey(rows: RivalRow[], minGames = 3): { nemesis: RivalRow | null; prey: RivalRow | null } {
  const eligible = rows.filter((r) => r.games >= minGames);
  const nemesis = eligible.filter((r) => r.score < 50).sort((a, b) => a.score - b.score || b.games - a.games)[0] ?? null;
  const prey = eligible.filter((r) => r.score > 50).sort((a, b) => b.score - a.score || b.games - a.games)[0] ?? null;
  return { nemesis, prey };
}

// ── Endgames by material ─────────────────────────────────────────────────────

export interface EndgameRow extends Tally {
  key: string;
  label: string;
  /** Most common pieces (without king and pawns) in this class for each side, e.g. "rb" / "rn". */
  mine: string;
  theirs: string;
}

const ORDER = 'qrbn';
const sig = (s: string) => [...s].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).join('');

function bishopSquareColours(fen: string, white: boolean): Set<'light' | 'dark'> {
  const out = new Set<'light' | 'dark'>();
  const rows = (fen.split(' ')[0] ?? '').split('/');
  rows.forEach((row, r) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        file += Number(ch);
        continue;
      }
      if (ch === (white ? 'B' : 'b')) out.add((file + (7 - r)) % 2 === 0 ? 'dark' : 'light');
      file++;
    }
  });
  return out;
}

const VALUE: Record<string, number> = { q: 9, r: 5, b: 3, n: 3 };
const worth = (x: string) => [...x].reduce((t, c) => t + (VALUE[c] ?? 0), 0);
const minors = (x: string) => [...x].filter((c) => c === 'b' || c === 'n').length;
const count = (x: string, c: string) => [...x].filter((y) => y === c).length;

/** A recognisable endgame class, from the scouted side's point of view. */
export function endgameLabel(mine: string, theirs: string, fen: string, side: Side): string {
  if (!mine && !theirs) return tk('Pawn endings');
  const diff = worth(mine) - worth(theirs);
  const sameShape = count(mine, 'q') === count(theirs, 'q') && count(mine, 'r') === count(theirs, 'r') && minors(mine) === minors(theirs);
  if (sameShape) {
    const q = count(mine, 'q');
    const r = count(mine, 'r');
    const m = minors(mine);
    if (q > 0) return m === 0 && r === 0 ? tk('Queen endings') : tk('Queen + pieces');
    if (r === 1 && m === 0) return tk('Rook endings');
    if (r === 2 && m === 0) return tk('Double-rook endings');
    if (r >= 1) {
      if (mine === 'rb' && theirs === 'rn') return tk('R+Bishop vs R+Knight');
      if (mine === 'rn' && theirs === 'rb') return tk('R+Knight vs R+Bishop');
      return tk('Rook + equal minors');
    }
    if (m === 1) {
      if (mine === 'b' && theirs === 'b') {
        const a = bishopSquareColours(fen, side === 'w');
        const o = bishopSquareColours(fen, side !== 'w');
        return [...a].some((c) => o.has(c)) ? tk('Same-colour bishops') : tk('Opposite-colour bishops');
      }
      if (mine === 'n' && theirs === 'n') return tk('Knight endings');
      return mine === 'b' ? tk('Bishop vs Knight') : tk('Knight vs Bishop');
    }
    return tk('Minor-piece endings');
  }
  if (diff >= 3) return tk('A piece or more up');
  if (diff <= -3) return tk('A piece or more down');
  if (diff === 2 && count(mine, 'r') > count(theirs, 'r')) return tk('Exchange up');
  if (diff === -2 && count(mine, 'r') < count(theirs, 'r')) return tk('Exchange down');
  return tk('Other imbalances');
}

/** Endgames grouped by the exact piece balance when the endgame starts, from the scouted side. */
export function endgameTable(facts: GameFacts[]): { rows: EndgameRow[]; reached: number; total: number } {
  const groups = new Map<string, { label: string; sigs: Map<string, number>; list: GameFacts[] }>();
  let reached = 0;
  for (const f of facts) {
    if (f.endgameStartPly === null || f.endgameStartPly < 1 || f.endgameStartPly >= f.plies) continue;
    reached++;
    // Read the material once the exchanges settle: the first ply after the start not followed by a capture.
    // `endgameStartPly` is the first ply played in the endgame, so the endgame board is after the ply before it.
    let k = f.endgameStartPly - 1;
    const limit = Math.min(f.plies - 1, k + 6);
    while (k < limit && f.game.moves[k + 1]?.san.includes('x')) k++;
    const fen = f.game.moves[k].afterFen;
    const board = fen.split(' ')[0] ?? '';
    const own = (white: boolean) => sig([...board].filter((c) => (white ? /[QRBN]/.test(c) : /[qrbn]/.test(c))).map((c) => c.toLowerCase()).join(''));
    const mine = own(f.side === 'w');
    const theirs = own(f.side !== 'w');
    const label = endgameLabel(mine, theirs, fen, f.side);
    const cur = groups.get(label) ?? { label, sigs: new Map<string, number>(), list: [] as GameFacts[] };
    cur.list.push(f);
    const key = `${mine}|${theirs}`;
    cur.sigs.set(key, (cur.sigs.get(key) ?? 0) + 1);
    groups.set(label, cur);
  }
  const rows = [...groups.values()]
    .map((g) => {
      const [mine, theirs] = [...g.sigs].sort((a, b) => b[1] - a[1])[0][0].split('|');
      return { ...tally(g.list), key: g.label, label: g.label, mine, theirs };
    })
    .sort((a, b) => b.games - a.games);
  return { rows, reached, total: facts.length };
}

// ── Psychology radar ─────────────────────────────────────────────────────────

export type PsychDimId = 'stability' | 'tilt' | 'recovery' | 'timeouts' | 'streak' | 'resigns';
export type PsychTone = 'good' | 'neutral' | 'bad';

export interface PsychDim {
  id: PsychDimId;
  label: string;
  /** Resilience 0–100: further out on the radar is steadier. */
  resilience: number | null;
  value: string;
  verdict: string;
  tone: PsychTone;
}

export function psychologyRadar(d: OpponentDossier): PsychDim[] {
  const p = d.psychology;
  const dims: PsychDim[] = [];

  const { early, late } = p.session;
  const fade = sessionFade(p);
  if (fade !== null) {
    const r = clamp(100 - Math.abs(early.score - late.score) * 2);
    // Same cut-off as the "fades in long sessions" conclusion: a drop of 12 points or more.
    // Same cut-offs as the nerves verdict: a drop of 12 points fades, under 5 either way is steady.
    const tone: PsychTone = fades(fade) ? 'bad' : Math.abs(fade) < 5 ? 'good' : 'neutral';
    dims.push({ id: 'stability', label: tk('Stability'), resilience: round(r), value: `${round(r)}/100`, verdict: tone === 'bad' ? tk('Swings') : tone === 'good' ? tk('Steady') : tk('Average'), tone });
  } else {
    dims.push({ id: 'stability', label: tk('Stability'), resilience: null, value: '–', verdict: tk('Few sessions'), tone: 'neutral' });
  }

  const tilt = p.tilt.tiltScore;
  dims.push(
    tilt === null
      ? { id: 'tilt', label: tk('Tilt'), resilience: null, value: '–', verdict: tk('Too few games'), tone: 'neutral' }
      : { id: 'tilt', label: tk('Tilt'), resilience: round(clamp(100 - tilt)), value: `${tilt}/100`, verdict: tilt >= TILT_SCORE_HIGH ? tk('High') : tilt > TILT_SCORE_MODERATE ? tk('Moderate') : tk('Low'), tone: tilt >= TILT_SCORE_HIGH ? 'bad' : tilt > TILT_SCORE_MODERATE ? 'neutral' : 'good' }
  );

  const after = p.tilt.postLoss;
  if (after.games >= TILT_MIN_GAMES) {
    const gap = after.score - d.overall.score;
    const tone: PsychTone = shakesOffLosses(gap) ? 'good' : tilts(gap) ? 'bad' : 'neutral';
    dims.push({ id: 'recovery', label: tk('Recovery'), resilience: round(clamp(50 + gap * 2.5)), value: `${after.score}%`, verdict: tone === 'good' ? tk('Bounces back') : tone === 'bad' ? tk('Slow') : tk('Average'), tone });
  } else {
    dims.push({ id: 'recovery', label: tk('Recovery'), resilience: null, value: '–', verdict: tk('Too few losses'), tone: 'neutral' });
  }

  const flag = p.flagRate;
  dims.push(
    flag === null
      ? { id: 'timeouts', label: tk('Timeouts'), resilience: null, value: '–', verdict: tk('No losses'), tone: 'neutral' }
      : { id: 'timeouts', label: tk('Timeouts'), resilience: round(clamp(100 - flag * 2)), value: `${flag}%`, verdict: flag < 15 ? tk('Good') : flag < 30 ? tk('Moderate') : tk('Flags often'), tone: flag < 15 ? 'good' : flag < 30 ? 'neutral' : 'bad' }
  );

  const streak = p.maxLossStreak;
  dims.push({ id: 'streak', label: tk('Loss streak'), resilience: round(clamp(100 - Math.max(0, streak - 2) * 10)), value: `${streak}`, verdict: streak <= 4 ? tk('Short') : streak < LONG_LOSS_STREAK ? tk('Normal') : tk('Long streaks'), tone: streak <= 4 ? 'good' : streak < LONG_LOSS_STREAK ? 'neutral' : 'bad' });

  const res = p.resignationRate;
  const earlyResign = resignsEarly(p);
  dims.push(
    res === null
      ? { id: 'resigns', label: tk('Resigns'), resilience: null, value: '–', verdict: tk('No losses'), tone: 'neutral' }
      : {
          id: 'resigns',
          label: tk('Resigns'),
          resilience: round(clamp(100 - Math.abs(res - 60) * 1.5)),
          value: `${res}%`,
          verdict: earlyResign ? tk('Gives up early') : res < 35 ? tk('Plays on') : tk('Normal'),
          tone: earlyResign ? 'bad' : 'neutral',
        }
  );
  return dims.map((dim) =>
    dim.resilience === null ? dim : { ...dim, resilience: round(clamp(dim.resilience + 4)) }
  );
}

// ── Clock use ────────────────────────────────────────────────────────────────

export interface TimeReport {
  games: number;
  /** Share of games that carry clock data, 0–100. */
  clockCoverage: number;
  bookExitMoves: number | null;
  /** Games where the clock fell under 30 seconds, 0–100. */
  under30: number | null;
  /** Error rate per move in time trouble divided by the rate with time; null without evals. */
  troubleErrorFactor: number | null;
  troubleErrorRate: number | null;
  calmErrorRate: number | null;
  /** Out-of-book moves played in under 2 seconds, 0–100. */
  fastMoves: number | null;
  /** Share of serious errors (out of book) that were fast moves, 0–100. */
  fastErrorShare: number | null;
  avgTroubleMove: number | null;
  flagLosses: number;
  flagWins: number;
  /** Share of the clock spent in each phase, 0–100. */
  phaseShare: Record<Phase, number> | null;
  /** Seconds left when the endgame starts, average. */
  endgameClock: number | null;
  bookExit: Record<Side, Array<{ name: string; eco: string | null; games: number; exitMove: number }>>;
}

function phaseOf(f: GameFacts, ply: number): Phase {
  return phaseOfPly(f.division, ply);
}

/** Leaving book after `bookDepth` plies means the first move out of book is move floor(depth / 2) + 1. */
export function bookExitMove(bookDepth: number): number {
  return Math.floor(bookDepth / 2) + 1;
}

export function timeReport(facts: GameFacts[]): TimeReport {
  const withClock = facts.filter((f) => f.clock && f.game.clocks && f.game.clocks.length === f.plies);
  const spentTotals: Record<Phase, number> = { opening: 0, middlegame: 0, endgame: 0 };
  let fast = 0;
  let outOfBook = 0;
  let seriousOut = 0;
  let seriousFast = 0;
  let troubleMoves = 0;
  let troubleErrors = 0;
  let calmMoves = 0;
  let calmErrors = 0;
  let under30 = 0;
  const endgameClocks: number[] = [];

  for (const f of withClock) {
    const clocks = f.game.clocks!;
    const c = f.clock!;
    const errorsAt = new Map((f.evals?.errors ?? []).filter((e) => e.severity !== 'inaccuracy').map((e) => [e.ply, e]));
    let prev = c.initial;
    let own = 0;
    let dipped = false;
    let endgameSeen = false;
    for (let i = 0; i < f.plies; i++) {
      const mover: Side = i % 2 === 0 ? 'w' : 'b';
      if (mover !== f.side) continue;
      const left = clocks[i];
      own++;
      // The clock does not run on a player's first move (same rule as the game facts).
      const spent = own === 1 ? 0 : Math.max(0, prev + c.increment - left);
      prev = left;
      spentTotals[phaseOf(f, i)] += spent;
      if (left < 30) dipped = true;
      if (!endgameSeen && f.endgameStartPly !== null && i >= f.endgameStartPly) {
        endgameSeen = true;
        endgameClocks.push(left);
      }
      if (i >= f.bookDepth) {
        outOfBook++;
        const isFast = spent < 2;
        if (isFast) fast++;
        if (errorsAt.has(i)) {
          seriousOut++;
          if (isFast) seriousFast++;
        }
      }
      if (f.evals) {
        const inTrouble = left < c.threshold;
        if (inTrouble) {
          troubleMoves++;
          if (errorsAt.has(i)) troubleErrors++;
        } else {
          calmMoves++;
          if (errorsAt.has(i)) calmErrors++;
        }
      }
    }
    if (dipped) under30++;
  }

  const spentAll = spentTotals.opening + spentTotals.middlegame + spentTotals.endgame;
  const troubleRate = troubleMoves >= 20 ? troubleErrors / troubleMoves : null;
  const calmRate = calmMoves >= 50 ? calmErrors / calmMoves : null;
  const troublePlies = withClock.map((f) => f.clock!.timeTroublePly).filter((x): x is number => x !== null);

  const bookExit: TimeReport['bookExit'] = { w: [], b: [] };
  for (const side of ['w', 'b'] as const) {
    const groups = new Map<string, GameFacts[]>();
    for (const f of facts.filter((x) => x.side === side)) groups.set(f.opening, [...(groups.get(f.opening) ?? []), f]);
    bookExit[side] = [...groups]
      .filter(([, l]) => l.length >= 2)
      .map(([name, l]) => ({
        name,
        eco: ecoRange(l.map((f) => f.eco)),
        games: l.length,
        exitMove: Math.round((mean(l.map((f) => bookExitMove(f.bookDepth))) ?? 0) * 10) / 10,
      }))
      .sort((a, b) => b.games - a.games);
  }

  const timeouts = (score: number) => facts.filter((f) => f.score === score && f.termination === 'timeout').length;

  return {
    games: facts.length,
    clockCoverage: facts.length ? round((withClock.length / facts.length) * 100) : 0,
    bookExitMoves: facts.length ? Math.round((mean(facts.map((f) => bookExitMove(f.bookDepth))) ?? 0) * 10) / 10 : null,
    under30: withClock.length ? round((under30 / withClock.length) * 100) : null,
    troubleErrorRate: troubleRate === null ? null : Math.round(troubleRate * 1000) / 10,
    calmErrorRate: calmRate === null ? null : Math.round(calmRate * 1000) / 10,
    troubleErrorFactor: troubleRate !== null && calmRate !== null && calmRate > 0 ? Math.round((troubleRate / calmRate) * 10) / 10 : null,
    fastMoves: outOfBook >= 30 ? round((fast / outOfBook) * 100) : null,
    fastErrorShare: seriousOut >= 5 ? round((seriousFast / seriousOut) * 100) : null,
    avgTroubleMove: troublePlies.length ? round((mean(troublePlies) ?? 0) / 2 + 1) : null,
    flagLosses: timeouts(0),
    flagWins: timeouts(1),
    phaseShare:
      spentAll > 0
        ? {
            opening: round((spentTotals.opening / spentAll) * 100),
            middlegame: round((spentTotals.middlegame / spentAll) * 100),
            endgame: round((spentTotals.endgame / spentAll) * 100),
          }
        : null,
    endgameClock: endgameClocks.length ? round(mean(endgameClocks)!) : null,
    bookExit,
  };
}

// ── Gambits and traps ────────────────────────────────────────────────────────

const BLACK_GAMBIT = /countergambit|budapest|englund|benko|latvian|elephant|rousseau|icelandic|volga|jaenisch|stafford|from'?s gambit|blumenfeld|marshall attack|albin/i;

export interface GambitRow extends Tally {
  name: string;
  kind: 'Gambit' | 'Trap';
  side: Side;
  last: string | null;
}

/** Gambits and traps the scouted player plays, and the ones played against them. */
export function gambitsAndTraps(facts: GameFacts[]): { theirs: GambitRow[]; faced: GambitRow[] } {
  const theirs = new Map<string, GameFacts[]>();
  const faced = new Map<string, GameFacts[]>();
  const add = (map: Map<string, GameFacts[]>, key: string, f: GameFacts) => map.set(key, [...(map.get(key) ?? []), f]);
  for (const f of facts) {
    const trap = matchTrap(f.sans);
    if (trap) add(trap.victim === f.side ? faced : theirs, `Trap|${trap.name}`, f);
    const name = f.opening;
    // The Queen's Gambit gives nothing away for long; it is not a gambit in the practical sense.
    if (/gambit/i.test(name) && !/queen'?s gambit/i.test(name)) {
      const gambiteer: Side = BLACK_GAMBIT.test(name) ? 'b' : 'w';
      const family = name.split(':')[0].trim();
      add(gambiteer === f.side ? theirs : faced, `Gambit|${family}`, f);
    }
  }
  const rows = (map: Map<string, GameFacts[]>) =>
    [...map]
      .map(([key, l]) => {
        const [kind, name] = key.split('|') as ['Gambit' | 'Trap', string];
        return { ...tally(l), name, kind, side: l[0].side, last: lastOf(l) };
      })
      .sort((a, b) => b.games - a.games);
  return { theirs: rows(theirs), faced: rows(faced) };
}

// ── Position explorer ────────────────────────────────────────────────────────

export interface ExploreMove extends Tally {
  san: string;
  uci: string;
  share: number;
  last: string | null;
}

/** Every move played from a position in the scouted player's games as one colour, ranked by frequency. */
export function movesFrom(games: OpponentGameSummary[], side: Side, fen4: string): { total: Tally; moves: ExploreMove[] } {
  const hits = new Map<string, { uci: string; facts: GameFacts[] }>();
  const reached: GameFacts[] = [];
  for (const g of games) {
    if (g.side !== side) continue;
    const idx = g.moves.findIndex((m) => m.beforeFen4 === fen4);
    if (idx < 0) continue;
    const f = buildLiteFacts(g);
    reached.push(f);
    const step = g.moves[idx];
    const cur = hits.get(step.san) ?? { uci: step.uci, facts: [] };
    cur.facts.push(f);
    hits.set(step.san, cur);
  }
  const total = tally(reached);
  return {
    total,
    moves: [...hits]
      .map(([san, h]) => ({ ...tally(h.facts), san, uci: h.uci, share: total.games ? round((h.facts.length / total.games) * 100) : 0, last: lastOf(h.facts) }))
      .sort((a, b) => b.games - a.games),
  };
}

/** Just enough of GameFacts for tally() and dates, without the full analysis. */
function buildLiteFacts(g: OpponentGameSummary): GameFacts {
  return { game: g, side: g.side, score: g.result === 'win' ? 1 : g.result === 'draw' ? 0.5 : 0 } as GameFacts;
}

/** "3d", "2mo", "1y" since an ISO date, for compact tables. */
export function ago(iso: string | null, now: number = Date.now(), t: Translator = englishT): string {
  if (!iso) return '–';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '–';
  const days = Math.max(0, Math.floor((now - ms) / 86_400_000));
  if (days < 1) return t('today');
  if (days < 7) return t('{n}d', { n: days });
  if (days < 31) return t('{n}w', { n: Math.floor(days / 7) });
  if (days < 365) return t('{n}mo', { n: Math.floor(days / 30) });
  return t('{n}y', { n: Math.floor(days / 365) });
}

import { Chess, type Color, type Square } from 'chess.js';
import type { ChessColor } from '@/types/chess';
import { readPawns } from './dossier/pawnStructure';

/*
 * The middlegame plan drawn on the board once a line is finished. Two sources, never invented:
 * - the engine's main continuation, read as each side's next moves (a piece moving twice is a route);
 * - pawn-structure rules: pawn breaks, outposts, weak pawns and files for the rooks.
 */

/** plan = the learner's next moves, idea = a structural idea, threat = the opponent's next moves. */
export type PlanKind = 'plan' | 'idea' | 'threat';

export interface PlanArrow {
  from: string;
  to: string;
  kind: PlanKind;
}

/** One piece's journey, e.g. N: b1, d2, f1. */
export interface PlanRoute {
  piece: string;
  squares: string[];
  kind: PlanKind;
}

export interface LinePlan {
  routes: PlanRoute[];
  arrows: PlanArrow[];
  /** Squares the learner wants a piece on; without an outpost, holes in reach or the most disputed central square. */
  keySquares: string[];
  /** Enemy pawns no pawn can defend, on a file the learner can use. */
  weakPawns: string[];
}

const FILES = 'abcdefgh';
/** Three moves a side: the plan grows out of the position just reached, not one ten moves later. */
const MAX_PV_PLIES = 6;
const MAX_PLAN_MOVES = 3;
const MAX_THREAT_MOVES = 3;

const at = (file: number, rank: number): Square | null =>
  file >= 0 && file < 8 && rank >= 1 && rank <= 8 ? (`${FILES[file]}${rank}` as Square) : null;
const fileOf = (sq: string) => FILES.indexOf(sq[0]);
const rankOf = (sq: string) => Number(sq[1]);
const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

/** `fen` with `side` to move. */
function turnTo(fen: string, side: Color): Chess {
  const parts = fen.split(' ');
  if (parts[1] !== side) {
    parts[1] = side;
    parts[3] = '-';
  }
  return new Chess(parts.join(' '));
}

/** Plays the move for its side as if the other side only waited; null when the pieces shown do not allow it. */
function playAlone(fen: string, side: Color, move: { from: string; to: string; promotion?: string }): string | null {
  try {
    const chess = turnTo(fen, side);
    chess.move(move);
    return chess.fen();
  } catch {
    return null;
  }
}

/**
 * Each side's next moves in the engine line, joined into one route per piece. Only moves the learner can
 * follow on the position shown: a move that needs an exchange or a reply first (a queen that took back on
 * d4 and goes on from there) would look like an illegal move of the piece standing there now.
 */
export function engineRoutes(fen: string, pvUci: string[], color: ChessColor): PlanRoute[] {
  const chess = new Chess(fen);
  const us: Color = color === 'white' ? 'w' : 'b';
  const routes: Array<PlanRoute & { side: Color; alive: boolean }> = [];
  const count: Record<Color, number> = { w: 0, b: 0 };
  const alone: Record<Color, string> = { w: fen, b: fen };
  const shown = new Chess(fen);
  let capturedOn: string | null = null;
  for (const uci of pvUci.slice(0, MAX_PV_PLIES)) {
    const side = chess.turn();
    const from = uci.slice(0, 2) as Square;
    let to = uci.slice(2, 4) as Square;
    // Lichess writes castling as king takes own rook (e1h1).
    if (chess.get(from)?.type === 'k' && chess.get(to)?.color === side) to = `${fileOf(to) > fileOf(from) ? 'g' : 'c'}${from[1]}` as Square;
    let move;
    try {
      move = chess.move({ from, to, promotion: uci[4] });
    } catch {
      break;
    }
    const taken = move.captured ? routes.find((r) => r.alive && r.side !== side && r.squares.at(-1) === to) : undefined;
    if (taken) taken.alive = false;
    const running = routes.find((r) => r.alive && r.side === side && r.squares.at(-1) === from);
    // Taking back is a reply, not a plan.
    const recapture = !!move.captured && capturedOn === to;
    capturedOn = move.captured ? to : null;
    if (!running && (recapture || count[side] >= (side === us ? MAX_PLAN_MOVES : MAX_THREAT_MOVES))) continue;
    const stands = shown.get(from);
    const next = running || (stands?.color === side && stands.type === move.piece) ? playAlone(alone[side], side, { from, to, promotion: uci[4] }) : null;
    if (!next) {
      if (running) running.alive = false; // the rest of its journey cannot be followed either
      continue;
    }
    alone[side] = next;
    if (running) running.squares.push(to);
    else {
      count[side]++;
      routes.push({ piece: move.piece.toUpperCase(), squares: [from, to], kind: side === us ? 'plan' : 'threat', side, alive: true });
    }
  }
  return routes
    .filter((r) => r.squares[0] !== r.squares.at(-1))
    .map(({ piece, squares, kind }) => ({ piece, squares, kind }));
}

/** Ideas read from the pawns for the side that learns the line. */
export function structuralPlan(fen: string, color: ChessColor): { routes: PlanRoute[]; keySquares: string[]; weakPawns: string[] } {
  const chess = new Chess(fen);
  const us: Color = color === 'white' ? 'w' : 'b';
  const them = other(us);
  const pawns = readPawns(fen);
  const own = pawns[us];
  const enemy = pawns[them];
  const up = us === 'w' ? 1 : -1;
  const rel = (rank: number) => (us === 'w' ? rank : 9 - rank);
  const hitByPawn = (sq: string, by: Set<string>, dir: number) =>
    [-1, 1].some((d) => by.has(at(fileOf(sq) + d, rankOf(sq) - dir) ?? ''));
  const central = (a: string, b: string) => Math.abs(fileOf(a) - 3.5) - Math.abs(fileOf(b) - 3.5);
  const king = chess.findPiece({ type: 'k', color: us })[0];

  // Pawn breaks: a push that hits an enemy pawn and is backed up on arrival.
  const breaks: PlanRoute[] = [];
  for (const from of own) {
    const f = fileOf(from);
    const flank = f <= 1 || f >= 6;
    if (flank && king && Math.abs(fileOf(king) - f) <= 2) continue; // the king's own cover stays put
    for (const step of rel(rankOf(from)) === 2 ? [1, 2] : [1]) {
      const to = at(f, rankOf(from) + up * step);
      if (!to || chess.get(to)) break;
      const hits = [-1, 1].some((d) => enemy.has(at(f + d, rankOf(to) + up) ?? ''));
      if (!hits || (!hitByPawn(to, own, up) && chess.attackers(to, us).length < chess.attackers(to, them).length)) continue;
      breaks.push({ piece: 'P', squares: [from, to], kind: 'idea' });
      break;
    }
  }
  breaks.sort((a, b) => central(a.squares[0], b.squares[0]));

  // Outposts: backed by our pawn, and no enemy pawn can ever attack them.
  const keySquares: string[] = [];
  for (let f = 1; f < 7; f++)
    for (const r of [5, 6]) {
      const sq = at(f, rel(r));
      if (!sq || own.has(sq) || enemy.has(sq) || !hitByPawn(sq, own, up)) continue;
      if ([...enemy].some((p) => Math.abs(fileOf(p) - f) === 1 && rel(rankOf(p)) > r)) continue;
      keySquares.push(sq);
    }

  // Weak pawns: no neighbour level with or behind them, and our file in front is half-open.
  const weakPawns: string[] = [];
  for (const p of enemy) {
    const f = fileOf(p);
    if ([...own].some((q) => fileOf(q) === f)) continue;
    if ([...enemy].some((q) => Math.abs(fileOf(q) - f) === 1 && rel(rankOf(q)) >= rel(rankOf(p)))) continue;
    weakPawns.push(p);
    // An isolated pawn is stopped on the square in front of it.
    const stop = at(f, rankOf(p) - up);
    if (stop && ![...enemy].some((q) => Math.abs(fileOf(q) - f) === 1) && !keySquares.includes(stop)) keySquares.push(stop);
  }
  weakPawns.sort(central);
  keySquares.sort(central);
  const keys = keySquares.slice(0, 3);
  const circled = keys.length ? keys : fallbackSquares(chess, us, enemy, rel);

  const routes = breaks.slice(0, 2);
  const knight = knightRoute(chess, us, keys, (sq) => hitByPawn(sq, enemy, -up));
  if (knight) routes.push(knight);
  const rook = rookToFile(chess, us, own, enemy);
  if (rook) routes.push(rook);
  const legal = routes.filter((r) => playAlone(fen, us, { from: r.squares[0], to: r.squares[1] }));
  return { routes: legal, keySquares: circled, weakPawns: weakPawns.slice(0, 2) };
}

/**
 * Squares to circle when there is no outpost: holes in the enemy camp that our pieces already reach, else
 * the central square both sides fight over most.
 */
function fallbackSquares(chess: Chess, us: Color, enemy: Set<string>, rel: (rank: number) => number): string[] {
  const holes: Array<{ sq: string; reach: number }> = [];
  for (let f = 1; f < 7; f++)
    for (const r of [5, 6]) {
      const sq = at(f, rel(r));
      if (!sq || enemy.has(sq) || [...enemy].some((p) => Math.abs(fileOf(p) - f) === 1 && rel(rankOf(p)) > r)) continue;
      const reach = chess.attackers(sq, us).length;
      if (reach) holes.push({ sq, reach });
    }
  if (holes.length) return holes.sort((a, b) => b.reach - a.reach || Math.abs(fileOf(a.sq) - 3.5) - Math.abs(fileOf(b.sq) - 3.5)).slice(0, 2).map((h) => h.sq);
  const fought = (['d4', 'e4', 'd5', 'e5'] as Square[])
    .map((sq) => ({ sq, ours: chess.attackers(sq, us).length, theirs: chess.attackers(sq, other(us)).length }))
    .sort((a, b) => Math.min(b.ours, b.theirs) - Math.min(a.ours, a.theirs) || b.ours + b.theirs - a.ours - a.theirs);
  return [fought[0].sq];
}

/** The shortest knight route (up to 3 jumps) to a key square, avoiding squares enemy pawns hit. */
function knightRoute(chess: Chess, us: Color, keys: string[], unsafe: (sq: string) => boolean): PlanRoute | null {
  if (keys.some((k) => { const p = chess.get(k as Square); return p?.color === us && p.type === 'n'; })) return null;
  let paths: string[][] = chess.findPiece({ type: 'n', color: us }).map((sq) => [sq]);
  const seen = new Set(paths.map((p) => p[0]));
  for (let jump = 0; jump < 3; jump++) {
    const next: string[][] = [];
    for (const path of paths) {
      const last = path[path.length - 1];
      for (const [df, dr] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) {
        const sq = at(fileOf(last) + df, rankOf(last) + dr);
        if (!sq || seen.has(sq) || chess.get(sq)?.color === us || unsafe(sq)) continue;
        if (keys.includes(sq)) return { piece: 'N', squares: [...path, sq], kind: 'idea' };
        // Only the final square may be fought over.
        if (chess.isAttacked(sq, other(us))) continue;
        seen.add(sq);
        next.push([...path, sq]);
      }
    }
    paths = next;
  }
  return null;
}

/** A rook move along its rank to a file without our pawns (open before half-open). */
function rookToFile(chess: Chess, us: Color, own: Set<string>, enemy: Set<string>): PlanRoute | null {
  const holds = (set: Set<string>, f: number) => [...set].some((p) => fileOf(p) === f);
  const rooks = chess.findPiece({ type: 'r', color: us });
  let best: { route: PlanRoute; score: number } | null = null;
  for (const from of rooks) {
    if (!holds(own, fileOf(from))) continue; // already on a useful file
    for (const dir of [-1, 1])
      for (let f = fileOf(from) + dir; ; f += dir) {
        const to = at(f, rankOf(from));
        if (!to || chess.get(to)) break;
        if (holds(own, f) || rooks.some((r) => fileOf(r) === f) || chess.isAttacked(to, other(us))) continue;
        const score = (holds(enemy, f) ? 0 : 10) - Math.abs(f - fileOf(from));
        if (!best || score > best.score) best = { route: { piece: 'R', squares: [from, to], kind: 'idea' }, score };
      }
  }
  return best?.route ?? null;
}

/**
 * The position with the learner to move, for asking the engine what they would like to play when the
 * opponent's replies hide it. Null when it already is their move or the opponent is in check.
 */
export function ownTurnFen(fen: string, color: ChessColor): string | null {
  const us: Color = color === 'white' ? 'w' : 'b';
  const chess = new Chess(fen);
  return chess.turn() === us || chess.inCheck() ? null : turnTo(fen, us).fen();
}

/** Whether the engine lines leave the learner's side without a plan to draw. */
export const needsOwnPlan = (plan: LinePlan) => plan.routes.filter((r) => r.kind === 'plan').length < 2;

/** The whole plan. Without an engine line (offline) the structural ideas still show. */
export function buildLinePlan(fen: string, color: ChessColor, pvs: string[][] = [], ownPv: string[] = []): LinePlan {
  const structure = structuralPlan(fen, color);
  // An engine line that is all exchanges leaves little to draw: then the engine's next line with a plan is used.
  const plans = (routes: PlanRoute[]) => routes.filter((r) => r.kind === 'plan').length;
  const lines = pvs.map((pv) => engineRoutes(fen, pv, color));
  let engine = lines.find((l) => plans(l) >= 2) ?? lines.reduce<PlanRoute[]>((best, l) => (plans(l) > plans(best) || !best.length ? l : best), []);
  const own = ownPv.length ? ownTurnFen(fen, color) : null;
  if (own && plans(engine) < 2) {
    const used = new Set(engine.map((r) => r.squares[0]));
    engine = [...engine, ...engineRoutes(own, ownPv, color).filter((r) => r.kind === 'plan' && !used.has(r.squares[0]))];
  }
  const planned = new Set(engine.filter((r) => r.kind === 'plan').map((r) => r.squares[0]));
  // The engine's move for a piece wins over the general idea for the same piece.
  const routes = [...engine, ...structure.routes.filter((r) => !planned.has(r.squares[0]))];
  return {
    routes,
    arrows: routes.flatMap((r) => r.squares.slice(1).map((to, i) => ({ from: r.squares[i], to, kind: r.kind }))),
    keySquares: structure.keySquares,
    weakPawns: structure.weakPawns,
  };
}

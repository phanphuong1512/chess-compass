import { Chess, SQUARES, type PieceSymbol, type Square } from 'chess.js';

/** What a lesson draws on the board besides its text. */
export interface PlanMove {
  from: string;
  to: string;
  /** A jump to another position: the plan stops before it. */
  scene?: unknown;
}

export interface PlanDrawing {
  arrows: Array<{ from: string; to: string; color: string }>;
  circles: Array<{ square: string; color: 'green' | 'blue' }>;
}

/** Moves of the plan drawn at once; a longer plan shows only its next few so the board stays readable. */
const FULL_PLAN = 7;
const NEXT_MOVES = 4;

/**
 * The road ahead from step `index`: one chain of arrows per piece, green for the piece that moves now and
 * blue for the ones that join later, with a circle where each of them is heading.
 */
export function planDrawing(steps: readonly PlanMove[], index: number): PlanDrawing {
  let end = index + 1;
  while (end < steps.length && !steps[end].scene) end++;
  const ahead = steps.slice(index, end);
  const moves = ahead.length > FULL_PLAN ? ahead.slice(0, NEXT_MOVES) : ahead;
  const routes: Array<{ at: string; hops: PlanMove[] }> = [];
  for (const m of moves) {
    const route = routes.find((r) => r.at === m.from);
    if (route) {
      route.at = m.to;
      route.hops.push(m);
    } else routes.push({ at: m.to, hops: [m] });
  }
  const arrows = new Map<string, PlanDrawing['arrows'][number]>();
  routes.forEach((r, i) =>
    r.hops.forEach((h) => {
      if (!arrows.has(h.from + h.to)) arrows.set(h.from + h.to, { from: h.from, to: h.to, color: i === 0 ? 'green' : 'blue' });
    })
  );
  return {
    arrows: [...arrows.values()],
    circles: routes.map((r, i) => ({ square: r.at, color: i === 0 ? ('green' as const) : ('blue' as const) })),
  };
}

/** Squares the piece on `square` controls. */
export function controlledSquares(fen: string, square: string): string[] {
  const board = new Chess(fen);
  const piece = board.get(square as Square);
  if (!piece) return [];
  return SQUARES.filter((s) => s !== square && board.attackers(s, piece.color).includes(square as Square));
}

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

/** Enemy pieces the piece on `square` really threatens: the king, a dearer piece, or an undefended one. */
export function threatenedSquares(fen: string, square: string): string[] {
  const board = new Chess(fen);
  const piece = board.get(square as Square);
  if (!piece) return [];
  return controlledSquares(fen, square).filter((s) => {
    const target = board.get(s as Square);
    if (!target || target.color === piece.color) return false;
    return VALUE[target.type] > VALUE[piece.type] || board.attackers(s as Square, target.color).length === 0;
  });
}

export interface LessonDrawing extends PlanDrawing {
  keySquares: string[];
  tinted: string[];
}

/** Everything drawn on one position: the plan from here, and what the piece just moved controls and threatens. */
export function lessonDrawing(fen: string, movedTo: string | null, ahead: readonly PlanMove[]): LessonDrawing {
  const plan = ahead.length ? planDrawing(ahead, 0) : { arrows: [], circles: [] };
  const threats = movedTo ? threatenedSquares(fen, movedTo).map((to) => ({ from: movedTo, to, color: 'red' })) : [];
  return {
    arrows: [...threats, ...plan.arrows],
    circles: plan.circles,
    keySquares: plan.circles.map((c) => c.square),
    tinted: movedTo ? controlledSquares(fen, movedTo) : [],
  };
}

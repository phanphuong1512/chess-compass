import { Chess, type Square } from 'chess.js';

/*
 * Turns what was written on a scoresheet into a legal game. Each cell costs as much as its text differs
 * from a legal move; the cheapest legal game over the whole sheet wins, so later moves correct earlier ones.
 */

export type Side = 'w' | 'b';

export interface SheetRow {
  w: string;
  b: string;
  /** The reader thinks the row is crossed out; it is skipped unless the game needs it. */
  struck?: boolean;
  /** The user said to leave the row out. */
  skip?: boolean;
}

/** match: written as played; fixed: read differently, one clear winner; check: another move fits nearly as well. */
export type CellStatus = 'match' | 'fixed' | 'check' | 'chosen';

export interface SheetMove {
  row: number;
  side: Side;
  /** The text in the cell, as read. */
  text: string;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  status: CellStatus;
  /** Other moves that could be meant, best first. Empty for a move that reads as written. */
  alternatives: string[];
}

export interface SheetResult {
  moves: SheetMove[];
  skippedRows: number[];
  /** First cell that has text but no legal move left (the game was over, or nothing fits). */
  stoppedAt: { row: number; side: Side } | null;
  /** '1-0', '0-1' or '1/2-1/2' when written in a cell or forced by the final position. */
  result: string | null;
}

/** Moves the user fixed, by cell: `cellKey(row, side)` → SAN. */
export type Pins = Record<string, string>;
export const cellKey = (row: number, side: Side) => `${row}${side}`;

const PIECES_VI: Record<string, string> = { V: 'K', H: 'Q', X: 'R', T: 'B', M: 'N' };
const CAP = 2.4;
const BLANK = 1.2;
const SKIP_ROW = 3;
const SKIP_PINNED = 50;
/** Text after the game is over: two such cells cost less than leaving the row out. */
const DEAD = 1.3;
const WIDTH = 40;
const SPREAD = 2.5;
const MATCH = 0.1;
/** A move is "clear" when every other move makes the sheet cost at least this much more. */
const MARGIN = 0.45;
const LOOKAHEAD = 12;

const LOOKALIKE: Record<string, number> = {};
for (const [pair, cost] of Object.entries({
  ce: 0.35, ao: 0.4, ad: 0.5, ac: 0.6, ae: 0.6, bd: 0.5, bh: 0.5, cd: 0.7, eg: 0.8, ag: 0.6, fe: 0.7, gd: 0.7, fh: 0.8,
  17: 0.35, 27: 0.6, 38: 0.45, 36: 0.5, 35: 0.55, 56: 0.55, 58: 0.6, 68: 0.5, 49: 0.5, 14: 0.7, 23: 0.6, 78: 0.7, 57: 0.7, 45: 0.8, 34: 0.8, 12: 0.7,
  bB: 0.25, hQ: 0.25, b6: 0.4, BR: 0.7, NK: 0.7, NR: 0.8, KR: 0.7, NQ: 0.8, B8: 0.5, g9: 0.4, gq: 0.4,
})) {
  LOOKALIKE[pair] = cost;
  LOOKALIKE[pair[1] + pair[0]] = cost;
}
const swap = (a: string, b: string) => (a === b ? 0 : LOOKALIKE[a + b] ?? 1);

function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j * 0.9);
  for (let i = 1; i <= a.length; i++) {
    const row = [i * 0.9];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 0.9, row[j - 1] + 0.9, prev[j - 1] + swap(a[i - 1], b[j - 1]));
    prev = row;
  }
  return prev[b.length];
}

/** The result when the cell holds one ("1-0", "½-½", "hòa"). */
export function resultIn(text: string): string | null {
  const s = text.toLowerCase().replace(/[–—]/g, '-').replace(/\s/g, '');
  if (/^1-0$/.test(s)) return '1-0';
  if (/^0-1$/.test(s)) return '0-1';
  if (/^(½-½|1\/2(-1\/2)?|½|0[.,]5-0[.,]5|hòa|hoà|draw)$/.test(s)) return '1/2-1/2';
  return null;
}

/** A cell in one notation: English piece letters, no check signs, capture sign kept apart. */
export function normaliseCell(raw: string): { text: string; capture: boolean } {
  let s = raw
    .normalize('NFC')
    .replace(/[–—−]/g, '-')
    .replace(/e\.?\s?p\.?$/i, '')
    .replace(/[\s.+#!?†‡=()]/g, '');
  if (/^[0OoQ]-?[0OoQ](-?[0OoQ])?$/.test(s)) return { text: s.replace(/-/g, '').length > 2 ? 'OOO' : 'OO', capture: false };
  s = s.replace(/^[Pp](?=[a-h])/, '');
  // A lone file letter with a rank is a pawn move whatever its case ("E4", "H3").
  if (/^[A-H][1-8]/.test(s)) s = s[0].toLowerCase() + s.slice(1);
  let head = s.slice(0, 1);
  let tail = s.slice(1);
  if (/[mtxvnkqr]/.test(head)) head = head.toUpperCase();
  head = PIECES_VI[head] ?? (/[ACDEFG]/.test(head) ? head.toLowerCase() : head);
  const promo = tail.match(/[1-8]([A-Za-z])$/)?.[1];
  if (promo) tail = tail.slice(0, -1) + (PIECES_VI[promo.toUpperCase()] ?? promo.toUpperCase());
  // A capture sign never stands right before a rank: that "x" is a badly written c ("Qx2").
  tail = tail.replace(/[xX](?=[1-8])/, 'c');
  const capture = /[xX:×*]/.test(tail);
  return { text: head + tail.replace(/[xX:×*-]/g, '').replace(/[A-H](?=[1-8])/g, (c) => c.toLowerCase()), capture };
}

/** Every way the move could be written, with what that spelling costs by itself. */
function spellings(chess: Chess, san: string): Array<[string, number]> {
  const bare = san.replace(/[+#]/g, '');
  if (bare.startsWith('O-O')) return [[bare.replace(/-/g, ''), 0]];
  const [core, promo = ''] = bare.replace('x', '').split('=');
  const to = core.slice(-2);
  const needed = core.slice(0, -2);
  if (/^[a-h]/.test(core)) {
    const back = chess.turn() === 'w' ? -1 : 1;
    const from = (needed || to[0]) + (Number(to[1]) + back);
    const list: Array<[string, number]> = [[core + promo, 0], [from + to + promo, 0.05]];
    if (needed) list.push([to + promo, 0.5]);
    else if (to[1] === '4' || to[1] === '5') list.push([to[0] + (Number(to[1]) + 2 * back) + to, 0.05]);
    if (promo) list.push([core, promo === 'Q' ? 0.1 : 0.7]);
    return list;
  }
  const P = core[0];
  const given = needed.slice(1);
  const list: Array<[string, number]> = [[core, 0]];
  if (given) list.push([P + to, 0.3]);
  for (const sq of chess.attackers(to as Square, chess.turn())) {
    if (chess.get(sq)?.type !== P.toLowerCase() || (given && !sq.includes(given))) continue;
    for (const d of [sq[0], sq[1], sq]) list.push([P + d + to, 0.05]);
  }
  return list;
}

interface Cell {
  row: number;
  side: Side;
  raw: string;
  text: string;
  capture: boolean;
  pin?: string;
}

interface Legal {
  san: string;
  capture: boolean;
  forms: Array<[string, number]>;
}

interface Step {
  cell: Cell;
  move: Legal;
  before: string;
  after: string;
  prev: Step | null;
}

interface State {
  fen: string;
  cost: number;
  last: Step | null;
  skipped: number[];
  dead: Cell | null;
}

const START = new Chess().fen();
const fen4 = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

class Solver {
  private legal = new Map<string, Legal[]>();

  movesAt(fen: string): Legal[] {
    const key = fen4(fen);
    let list = this.legal.get(key);
    if (!list) {
      // SAN only: chess.js builds each verbose move by generating the whole position again.
      const chess = new Chess(fen);
      list = chess.moves().map((san) => ({ san, capture: san.includes('x'), forms: spellings(chess, san) }));
      this.legal.set(key, list);
    }
    return list;
  }

  private after = new Map<string, string>();

  play(fen: string, san: string): string {
    const key = `${fen}|${san}`;
    let next = this.after.get(key);
    if (!next) {
      const chess = new Chess(fen);
      chess.move(san);
      next = chess.fen();
      this.after.set(key, next);
    }
    return next;
  }

  private distances = new Map<string, number>();

  private apart(a: string, b: string): number {
    const key = `${a}|${b}`;
    let d = this.distances.get(key);
    if (d === undefined) this.distances.set(key, (d = distance(a, b)));
    return d;
  }

  cost(cell: Cell, m: Legal): number {
    if (cell.pin) return cell.pin === m.san ? 0 : SKIP_PINNED;
    if (!cell.text) return BLANK;
    let best = CAP;
    for (const [form, extra] of m.forms) if (extra < best) best = Math.min(best, this.apart(cell.text, form) + extra);
    return Math.min(CAP, best + (cell.capture !== m.capture && cell.text[0] !== 'O' ? 0.06 : 0));
  }

  step(states: State[], cell: Cell, width: number): State[] {
    const dead: State[] = [];
    const tries: Array<{ s: State; m: Legal; cost: number }> = [];
    for (const s of states) {
      const moves = s.dead ? [] : this.movesAt(s.fen);
      if (!moves.length) dead.push({ ...s, cost: s.cost + (cell.raw ? DEAD : 0), dead: s.dead ?? (cell.raw ? cell : null) });
      for (const m of moves) tries.push({ s, m, cost: s.cost + this.cost(cell, m) });
    }
    tries.sort((a, b) => a.cost - b.cost);
    // Positions are only worked out for moves that can stay in the beam.
    const seen = new Set<string>();
    const out = dead;
    for (const { s, m, cost } of tries) {
      if (seen.size >= width || cost > tries[0].cost + SPREAD) break;
      const fen = this.play(s.fen, m.san);
      if (seen.has(fen4(fen))) continue;
      seen.add(fen4(fen));
      out.push({ ...s, fen, cost, last: { cell, move: m, before: s.fen, after: fen, prev: s.last } });
    }
    return prune(out, width);
  }
}

function prune(states: State[], width: number): State[] {
  const best = new Map<string, State>();
  for (const s of states) {
    const key = s.dead ? `dead${s.fen}` : fen4(s.fen);
    const old = best.get(key);
    if (!old || s.cost < old.cost) best.set(key, s);
  }
  const sorted = [...best.values()].sort((a, b) => a.cost - b.cost);
  return sorted.filter((s) => s.cost <= sorted[0].cost + SPREAD).slice(0, width);
}

const stepsOf = (s: State): Step[] => {
  const out: Step[] = [];
  for (let n = s.last; n; n = n.prev) out.push(n);
  return out.reverse();
};

/** The most likely legal game for the sheet. */
export function resolveSheet(rows: SheetRow[], pins: Pins = {}): SheetResult {
  const work = solve(rows, pins);
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}

/** The same, giving the page a turn every few milliseconds; null when `signal` is aborted. */
export async function resolveSheetAsync(rows: SheetRow[], pins: Pins, signal: AbortSignal): Promise<SheetResult | null> {
  const work = solve(rows, pins);
  let turn = Date.now();
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
    if (Date.now() - turn > 12) {
      await new Promise((r) => setTimeout(r));
      if (signal.aborted) return null;
      turn = Date.now();
    }
  }
}

function* solve(rows: SheetRow[], pins: Pins): Generator<void, SheetResult> {
  let result: string | null = null;
  const cells = rows.map((r, row) =>
    (['w', 'b'] as const).map((side): Cell => {
      const raw = (r[side] ?? '').trim();
      const found = resultIn(raw);
      if (found && !r.skip) result = found;
      const pin = pins[cellKey(row, side)];
      return { row, side, raw: found ? '' : raw, ...(found ? { text: '', capture: false } : normaliseCell(raw)), ...(pin ? { pin } : {}) };
    })
  );
  // Nothing is played after the last cell that has text, struck-out rows aside.
  const written = (c: Cell) => Boolean(c.raw || c.pin);
  let lastRow = -1;
  cells.forEach((pair, i) => {
    if (!rows[i].skip && !rows[i].struck && pair.some(written)) lastRow = i;
  });

  const solver = new Solver();
  let states: State[] = [{ fen: START, cost: 0, last: null, skipped: [], dead: null }];
  for (let i = 0; i <= lastRow; i++) {
    const [w, b] = cells[i];
    const pinned = Boolean(w.pin || b.pin);
    const blank = !written(w) && !written(b);
    if (rows[i].skip || blank) {
      if (!blank) states = states.map((s) => ({ ...s, skipped: [...s.skipped, i] }));
      continue;
    }
    const skipCost = pinned ? SKIP_PINNED : rows[i].struck ? 0 : SKIP_ROW;
    const skipped = states.map((s) => ({ ...s, cost: s.cost + skipCost, skipped: [...s.skipped, i] }));
    let played = states.map((s) => (rows[i].struck && !pinned ? { ...s, cost: s.cost + 1 } : s));
    played = solver.step(played, w, WIDTH);
    if (i < lastRow || written(b)) played = solver.step(played, b, WIDTH);
    states = prune([...played, ...skipped], WIDTH);
    yield;
  }

  const best = states[0];
  const steps = stepsOf(best);
  const sequence = steps.map((s) => s.cell);
  const moves: SheetMove[] = [];
  for (const [i, s] of steps.entries()) {
    yield;
    const own = solver.cost(s.cell, s.move);
    const played = new Chess(s.before).move(s.move.san);
    const base = { row: s.cell.row, side: s.cell.side, text: s.cell.raw, san: s.move.san, uci: played.lan, fenBefore: s.before, fenAfter: s.after };
    if (s.cell.pin === s.move.san) {
      moves.push({ ...base, status: 'chosen', alternatives: [] });
      continue;
    }
    if (s.cell.raw && own <= MATCH) {
      moves.push({ ...base, status: 'match', alternatives: [] });
      continue;
    }
    // How well does the rest of the sheet read after each other candidate?
    const ahead = sequence.slice(i + 1, i + 1 + LOOKAHEAD);
    const ranked = solver
      .movesAt(s.before)
      .map((m) => ({ m, cost: solver.cost(s.cell, m) }))
      .sort((a, b) => a.cost - b.cost)
      .slice(0, 8)
      .concat({ m: s.move, cost: own })
      .filter((c, k, all) => all.findIndex((x) => x.m.san === c.m.san) === k)
      .map((c) => {
        let line: State[] = [{ fen: solver.play(s.before, c.m.san), cost: c.cost, last: null, skipped: [], dead: null }];
        for (const cell of ahead) line = solver.step(line, cell, 6);
        return { san: c.m.san, cost: line[0].cost };
      })
      .sort((a, b) => a.cost - b.cost);
    const mine = ranked.find((r) => r.san === s.move.san)!.cost;
    const others = ranked.filter((r) => r.san !== s.move.san);
    const clear = s.cell.raw !== '' && own < CAP && others.every((r) => r.cost >= mine + MARGIN);
    moves.push({ ...base, status: clear ? 'fixed' : 'check', alternatives: others.slice(0, 5).map((r) => r.san) });
  }

  const final = new Chess(best.fen);
  if (final.isCheckmate()) result = final.turn() === 'w' ? '0-1' : '1-0';
  else if (final.isStalemate()) result = '1/2-1/2';
  return {
    moves,
    skippedRows: best.skipped,
    stoppedAt: best.dead ? { row: best.dead.row, side: best.dead.side } : null,
    result,
  };
}

/** Typed or pasted moves as rows: "1. e4 e5 2. Mf3 …", one pair per line, with or without numbers. */
export function rowsFromText(text: string): SheetRow[] {
  const tokens = text
    .replace(/^\s*\[.*\]\s*$/gm, ' ')
    .replace(/\{[^}]*\}|\([^)]*\)/g, ' ')
    .replace(/([0Oo])\s*[-–—]\s*(?=[0Oo](?![-–—]?1))/g, '$1-')
    .replace(/(^|\s)\d{1,3}\s*(\.+|\)|…)/g, ' ')
    .split(/[\s,;|]+/)
    .filter((s) => s && !/^(\d+|\.+|…|\$\d+|\*)$/.test(s))
    .map((s) => (/^[-_?]+$/.test(s) ? '' : s));
  const rows: SheetRow[] = [];
  for (let i = 0; i < tokens.length; i += 2) rows.push({ w: tokens[i], b: tokens[i + 1] ?? '' });
  return rows;
}

export interface SheetDetails {
  white: string;
  black: string;
  result: string;
  /** yyyy-mm-dd */
  date: string;
  event?: string;
}

const tag = (s: string) => s.replace(/["\\\r\n\]]/g, ' ').replace(/\s+/g, ' ').trim();

/** The resolved game as PGN with its headers. */
export function sheetPgn(moves: Array<Pick<SheetMove, 'san'>>, d: SheetDetails): string {
  const chess = new Chess();
  for (const [key, value] of [
    ['Event', d.event || '?'],
    ['Site', '?'],
    ['Date', d.date.replace(/-/g, '.')],
    ['Round', '?'],
    ['White', d.white || '?'],
    ['Black', d.black || '?'],
    ['Result', d.result],
  ]) chess.setHeader(key, tag(value));
  for (const m of moves) chess.move(m.san);
  return chess.pgn();
}

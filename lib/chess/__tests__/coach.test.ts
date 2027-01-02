import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { askMove, askPlan, askThreat, lineFrom, turningPoint, type Evaluate } from '../coach';
import { THEMES, themeOf } from '../mistakeThemes';
import type { MoveReviewItem } from '../gameReview';

const after = (...sans: string[]) => {
  const c = new Chess();
  for (const s of sans) c.move(s);
  return c.fen();
};
/** An engine that answers from a list: FEN side/board → score (White's view), mate and line. */
const engine = (answers: Record<string, { cp: number; mate?: number; pv: string[] }>): Evaluate => async (fen) => {
  const a = answers[fen.split(' ').slice(0, 2).join(' ')] ?? { cp: 0, pv: [] };
  const line = lineFrom(fen, a.pv);
  return { scoreCp: a.cp, mate: a.mate ?? null, topLines: line.length ? [{ pvIndex: 1, moveUci: line[0].uci, moveSan: line[0].san, pvUci: a.pv, scoreCp: a.cp, cp: a.cp, mate: a.mate ?? null }] : [] };
};
const key = (fen: string) => fen.split(' ').slice(0, 2).join(' ');
const passed = (fen: string) => {
  const [b, turn] = fen.split(' ');
  return `${b} ${turn === 'w' ? 'b' : 'w'}`;
};

test('a line stops at the first illegal move', () => {
  assert.deepEqual(lineFrom(new Chess().fen(), ['e2e4', 'e7e5', 'e1e5', 'd2d4']).map((m) => m.san), ['e4', 'e5']);
  assert.deepEqual(lineFrom('nonsense', ['e2e4']), []);
});

test('threat: mate, material, none, check', async () => {
  const scholar = after('e4', 'e5', 'Bc4', 'Nc6', 'Qh5');
  const a = await askThreat(scholar, engine({ [passed(scholar)]: { cp: 30000, mate: 1, pv: ['h5f7'] } }));
  assert.match(a.text[0], /Qxf7#, with checkmate/);
  const quiet = after('e4', 'e5', 'a3');
  const b = await askThreat(quiet, engine({ [passed(quiet)]: { cp: 40, pv: ['g1f3'] }, [key(quiet)]: { cp: -10, pv: ['g8f6'] } }));
  assert.match(b.text[0], /no direct threat/);
  const check = after('e4', 'e5', 'Nf3', 'd6', 'Bb5+');
  const c = await askThreat(check, engine({ [key(check)]: { cp: 20, pv: ['c7c6'] } }));
  assert.match(c.text[0], /It is check/);
  assert.equal(c.line[0].san, 'c6');
});

test('plan: only the asked side’s own moves are explained', async () => {
  const fen = after('e4', 'e5');
  const a = await askPlan(fen, 'white', engine({ [key(fen)]: { cp: 30, pv: ['g1f3', 'b8c6', 'f1b5', 'a7a6'] } }));
  assert.equal(a.text.length, 3);
  assert.match(a.text[1], /^Nf3: /);
  assert.match(a.text[2], /^Bb5: /);
  assert.equal(a.line.length, 4);
});

test('another move: compared with the best one', async () => {
  const fen = after('e4', 'e5', 'Nf3', 'Nc6');
  const bad = after('e4', 'e5', 'Nf3', 'Nc6', 'Nxe5');
  const evaluate = engine({ [key(fen)]: { cp: 40, pv: ['f1b5'] }, [key(bad)]: { cp: -350, pv: ['c6e5'] } });
  const a = await askMove(fen, 'f3e5', evaluate);
  assert.ok(a.loss > 20);
  assert.match(a.text[0], /Nxe5 is a mistake.*Bb5 was best/);
  assert.match(a.text[1], /Nxe5/);
  const best = await askMove(fen, 'f1b5', evaluate);
  assert.equal(best.loss, 0);
});

test('turning point is the largest loss, and a clean game has none', () => {
  const m = (ply: number, before: number, aft: number, classification: string) => ({ ply, winProbBefore: before, winProbAfter: aft, classification }) as MoveReviewItem;
  assert.equal(turningPoint([m(0, 50, 49, 'best'), m(1, 60, 40, 'mistake'), m(2, 70, 20, 'blunder')]), 3);
  assert.equal(turningPoint([m(1, 50, 42, 'inaccuracy')]), null);
});

test('themes read from the board', () => {
  const theme = (fenBefore: string, playedUci: string, bestUci: string | null, phase: 'opening' | 'middlegame' | 'endgame' = 'middlegame') => themeOf({ fenBefore, playedUci, bestUci, phase });
  // Back rank: the rook leaves, Re1 is mate.
  assert.equal(theme('4r1k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d5', 'h2h3'), 'back-rank');
  assert.equal(theme('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'h2h3', 'd1d8'), 'missed-mate');
  assert.equal(theme(after('e4', 'e5', 'Nf3', 'Nc6'), 'f3e5', 'f1b5', 'opening'), 'hanging');
  assert.equal(theme(after('f3', 'e5'), 'g2g4', 'e2e4', 'opening'), 'allowed-mate');
  assert.equal(theme('3q2k1/5ppp/8/8/8/8/3Q1PPP/6K1 w - - 0 1', 'h2h3', 'd2d8'), 'missed-mate');
  assert.equal(theme('3r2k1/5ppp/8/8/3P4/8/3R1PPP/6K1 w - - 0 1', 'd2d3', 'g1f1', 'endgame'), 'rook-endgame');
  assert.equal(theme('6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', 'h2h4', 'g1f1', 'endgame'), 'pawn-endgame');
  assert.equal(theme(after('e4', 'e5', 'Nf3', 'Nc6'), 'a2a3', 'f1b5', 'opening'), 'opening');
  for (const t of Object.values(THEMES)) assert.ok(t.label && t.principle);
});

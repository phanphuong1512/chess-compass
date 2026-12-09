import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { bestMoves, defenceMove, detectEnd, moveOutcome, outcomeOf, textbookWin, worse } from '../judge';
import { DAY, recordRun, parseProgress } from '../progress';
import { POSITIONS, FAMILIES, catalogTexts } from '../catalog';
import { pieceCount, type TbMove, type TbPosition } from '../tablebase';
import { vi } from '../../i18n/vi';

const mv = (uci: string, category: TbMove['category'], dtm: number | null = null, extra: Partial<TbMove> = {}): TbMove => ({
  uci,
  san: uci,
  category,
  dtz: dtm,
  dtm,
  checkmate: false,
  stalemate: false,
  insufficient_material: false,
  ...extra,
});
const pos = (category: TbPosition['category'], moves: TbMove[]): TbPosition => ({
  category,
  dtz: null,
  dtm: null,
  checkmate: false,
  stalemate: false,
  insufficient_material: false,
  moves,
});

test('outcomes: cursed wins and blessed losses are draws over the board', () => {
  assert.equal(outcomeOf('win'), 'win');
  assert.equal(outcomeOf('cursed-win'), 'draw');
  assert.equal(outcomeOf('blessed-loss'), 'draw');
  assert.equal(moveOutcome(mv('a', 'loss')), 'win'); // opponent lost = mover wins
  assert.equal(moveOutcome(mv('a', 'draw', null, { checkmate: true })), 'win');
  assert.ok(worse('win', 'draw'));
  assert.ok(!worse('draw', 'draw'));
});

test('best moves: fastest mate when winning, longest resistance when losing', () => {
  const winning = pos('win', [mv('slow', 'loss', -9), mv('fast', 'loss', -3), mv('drawn', 'draw')]);
  assert.deepEqual(bestMoves(winning).map((m) => m.uci), ['fast', 'slow']);
  const losing = pos('loss', [mv('short', 'win', 3), mv('long', 'win', 11)]);
  assert.equal(defenceMove(losing, '8/8/8/8/8/8/8/8 w - - 0 1', () => 0), 'long');
});

test('end detection by goal', () => {
  const mate = new Chess('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1');
  assert.deepEqual(detectEnd(mate, 'win', 'w', 10), { result: 'success', reason: 'checkmate' });
  const stale = new Chess('7k/8/6QK/8/8/8/8/8 b - - 0 1');
  assert.deepEqual(detectEnd(stale, 'win', 'w', 10), { result: 'failed', reason: 'stalemate' });
  assert.deepEqual(detectEnd(stale, 'draw', 'b', 10), { result: 'success', reason: 'stalemate' });
  assert.equal(detectEnd(new Chess('8/8/8/4k3/8/8/8/4K2R w - - 0 1'), 'win', 'w', 3), null);
  assert.equal(detectEnd(new Chess('8/8/8/4k3/8/8/8/4K2R w - - 0 1'), 'win', 'w', 160)?.reason, 'move-cap');
});

test('textbook win: queen or rook against a bare king', () => {
  assert.ok(textbookWin('8/8/8/4k3/8/8/8/4K2R w - - 0 1', 'w'));
  assert.ok(!textbookWin('8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', 'w'));
  assert.ok(!textbookWin('8/8/8/4k3/8/r7/8/4K2R w - - 0 1', 'w'));
});

test('mastery: solved, confirmed after 2 days, mastered 7 days later', () => {
  const t0 = 1_000_000;
  let r = recordRun(undefined, 'clean', t0);
  assert.equal(r.next.stage, 1);
  assert.equal(r.advancedTo, 1);
  r = recordRun(r.next, 'clean', t0 + DAY); // too soon
  assert.equal(r.next.stage, 1);
  assert.equal(r.advancedTo, null);
  r = recordRun(r.next, 'clean', t0 + 2 * DAY);
  assert.equal(r.next.stage, 2);
  r = recordRun(r.next, 'clean', t0 + 8 * DAY);
  assert.equal(r.next.stage, 2);
  r = recordRun(r.next, 'clean', t0 + 9 * DAY);
  assert.equal(r.next.stage, 3);
  const f = recordRun(r.next, 'failed', t0 + 10 * DAY);
  assert.ok(f.next.revisit);
  assert.equal(f.next.stage, 3);
  assert.equal(recordRun(undefined, 'assisted', t0).next.stage, 0);
  assert.deepEqual(parseProgress('{"x":{"stage":9}}').x.stage, 0);
});

test('catalog: unique ids, legal positions, at most 7 pieces, known family', () => {
  const ids = new Set(POSITIONS.map((p) => p.id));
  assert.equal(ids.size, POSITIONS.length);
  for (const p of POSITIONS) {
    assert.doesNotThrow(() => new Chess(p.fen), p.id);
    assert.ok(pieceCount(p.fen) <= 7, p.id);
    assert.ok(FAMILIES.some((f) => f.id === p.family), p.id);
  }
});

test('catalog: every text is translated', () => {
  assert.deepEqual(catalogTexts().filter((t) => !(t in vi)), []);
});

import { DrillSession } from '../session';
import { POSITIONS as ALL } from '../catalog';

test('session: a mistake is reported and not played; best play ends in success', async () => {
  const position = ALL.find((p) => p.id === 'square-of-the-pawn')!;
  // Fake oracle: from the start, f4e4 keeps the draw, f4g4 loses. Later positions: any king move draws,
  // and the defence just pushes the pawn.
  const probe = async (fen: string) => {
    const c = new Chess(fen);
    const moves = c.moves({ verbose: true }).map((m) => {
      const uci = m.from + m.to + (m.promotion ?? '');
      const loses = fen === position.fen && uci !== 'f4e4' && uci !== 'f4e5';
      return mv(uci, loses ? 'win' : 'draw');
    });
    return pos('draw', moves);
  };
  const s = new DrillSession(position, probe, () => 0);
  const bad = await s.heroMove('f4g4');
  assert.equal(bad.kind, 'mistake');
  assert.equal(s.moves.length, 0);
  assert.equal(s.mistakes, 1);
  const good = await s.heroMove('f4e4');
  assert.equal(good.kind, 'continue');
  assert.equal(s.moves.length, 2);
  assert.equal(s.holdStreak, 1);
  assert.ok(s.takeBack());
  assert.equal(s.moves.length, 0);
  assert.equal(s.holdStreak, 0);
  assert.equal((await s.heroMove('e2e4')).kind, 'illegal');
});

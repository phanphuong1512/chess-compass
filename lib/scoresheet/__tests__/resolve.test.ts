import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { normaliseCell, resolveSheet, rowsFromText, sheetPgn, type SheetRow } from '../resolve';

const sans = (r: ReturnType<typeof resolveSheet>) => r.moves.map((m) => m.san).join(' ');
const at = (r: ReturnType<typeof resolveSheet>, row: number, side: 'w' | 'b') => r.moves.find((m) => m.row === row - 1 && m.side === side);

/** A real handwritten sheet as written: wrong squares in rows 3, 14, 15 and 20, rows 12 and 13 crossed out. */
const REAL: SheetRow[] = `e4 c5|Nf3 d6|c3 Nf3|Be2 Nc6|d4 g6|0-0 Bg7|Qc2 0-0|Rd1 Qc7|h3 b6|Bf4 Bb7|Nbd2 Rac8|~Qd7 dxc5|~b |Rc1 Qd5|dxc5 dxc5|Nb3 Qe8|Bh2 a5|Bb5 Ra8|e5 dxe5|Nxe5 Qc8|Nxb7 Qxb7|Bxc6 Qxc6|Bxe5 Qb6|Qe2 Qb7|c4 Rac8|c5 Ne8|Bxg7 Kxg7|Ne5 Rc7|c6 Qc8|Nd7 `
  .split('|')
  .map((r) => {
    const struck = r.startsWith('~');
    const [w, b = ''] = r.replace('~', '').split(' ');
    return { w, b, struck };
  });

test('a real sheet with wrong squares and crossed-out rows becomes the game that was played', () => {
  const r = resolveSheet(REAL);
  assert.deepEqual(r.skippedRows, [11, 12]);
  assert.equal(r.stoppedAt, null);
  assert.equal(at(r, 3, 'b')?.san, 'Nf6');
  assert.equal(at(r, 15, 'b')?.san, 'bxc5');
  assert.equal(at(r, 20, 'w')?.san, 'Nxc5');
  // The final position printed next to the sheet.
  assert.equal(r.moves.at(-1)?.fenAfter.split(' ')[0], '2q1nr2/2rNppkp/2P3p1/p7/8/7P/PP2QPP1/2RR2K1');
  for (const [row, side] of [[3, 'b'], [15, 'b'], [20, 'w']] as const) assert.notEqual(at(r, row, side)?.status, 'match');
  assert.ok(r.moves.filter((m) => m.status === 'match').length >= 48);
});

test('misread letters from the photo reader still give the same game', () => {
  const noisy = REAL.map((r) => ({ ...r }));
  noisy[6].w = 'Qx2';
  noisy[10].b = 'Ruc8';
  noisy[22].w = 'Bxc5';
  assert.equal(sans(resolveSheet(noisy)), sans(resolveSheet(REAL)));
});

test('Vietnamese, international and long notation give the same moves', () => {
  const want = 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O Qd6 Re1 Bg4';
  for (const text of [
    '1. e4 e5 2. Mf3 Mc6 3. Tb5 a6 4. Txc6 dxc6 5. 0-0 Hd6 6. Xe1 Tg4',
    'e4 e5\nNf3 Nc6\nBb5 a6\nB:c6 dc6\no-o Qd6\nRe1 Bg4',
    '1 e2e4 e7e5 2 Ng1f3 Nb8c6 3 Bf1b5 a7a6 4 Bb5xc6 d7xc6 5 0 - 0 Qd8d6 6 Rf1e1 Bc8g4',
    '1. E4 E5 2. mf3 mc6 3. tb5 A6 4. txc6 dxc6 5. O-O hd6 6. xe1 tg4',
  ]) {
    const r = resolveSheet(rowsFromText(text));
    assert.equal(sans(r), want, text);
    assert.ok(r.moves.every((m) => m.status === 'match' || m.text === 'hd6' || m.text === 'tg4'), text);
  }
});

test('an unreadable cell is marked and a user choice re-reads the rest', () => {
  const rows = rowsFromText('1. e4 ? 2. Nf3 Nc6 3. Bb5');
  const r = resolveSheet(rows);
  assert.equal(at(r, 1, 'b')?.status, 'check');
  const fixed = resolveSheet(rows, { '0b': 'e5' });
  assert.equal(sans(fixed), 'e4 e5 Nf3 Nc6 Bb5');
  assert.equal(at(fixed, 1, 'b')?.status, 'chosen');
});

test('an ambiguous move asks instead of guessing silently', () => {
  // Both knights reach d2.
  const r = resolveSheet(rowsFromText('1. d4 d5 2. Nf3 Nf6 3. e3 e6 4. Nd2'));
  assert.equal(r.moves.at(-1)?.status, 'check');
  assert.ok(r.moves.at(-1)!.alternatives.some((s) => /^N.d2$/.test(s)));
});

test('rows the user leaves out, results in a cell, and text after mate', () => {
  const rows = rowsFromText('1. e4 e5 2. a3 a6 3. Nf3 Nc6');
  rows[1].skip = true;
  assert.equal(sans(resolveSheet(rows)), 'e4 e5 Nf3 Nc6');
  const mate = resolveSheet(rowsFromText('1. f3 e5 2. g4 Hh4 3. a3 a6'), { '0w': 'f3', '1w': 'g4', '1b': 'Qh4#' });
  assert.equal(sans(mate), 'f3 e5 g4 Qh4#');
  assert.equal(mate.result, '0-1');
  assert.deepEqual(mate.stoppedAt, { row: 2, side: 'w' });
  const res = resolveSheet([{ w: 'e4', b: 'e5' }, { w: '1-0', b: '' }]);
  assert.equal(res.result, '1-0');
  assert.equal(res.moves.length, 2);
  assert.deepEqual(resolveSheet([]).moves, []);
});

test('promotion in both languages, and castling typed in many ways', () => {
  assert.deepEqual(normaliseCell('e8=H'), { text: 'e8Q', capture: false });
  assert.deepEqual(normaliseCell('dxe8H+'), { text: 'de8Q', capture: true });
  assert.equal(normaliseCell('o-o-o').text, 'OOO');
  assert.equal(normaliseCell('0–0').text, 'OO');
});

test('the PGN has clean headers and loads again', () => {
  const r = resolveSheet(rowsFromText('1. e4 e5 2. Nf3'));
  const pgn = sheetPgn(r.moves, { white: 'A "x"]\n[Evil "1', black: '', result: '1/2-1/2', date: '2027-01-02', event: 'Club' });
  const chess = new Chess();
  chess.loadPgn(pgn);
  assert.equal(chess.history().length, 3);
  assert.equal(chess.getHeaders().Date, '2027.01.02');
  assert.equal(chess.getHeaders().Evil, undefined);
});

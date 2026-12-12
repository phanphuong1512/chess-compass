import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getGameResultBadges } from '../gameInsights';

const FEN = '4k3/8/8/8/8/8/8/4K2R w K - 0 40';
const icons = (b: ReturnType<typeof getGameResultBadges>) => b.map((x) => `${x.square}:${x.icon ?? x.glyph}`);

test('a resignation shows a flag even though every PGN has a TimeControl tag', () => {
  const pgn = '[TimeControl "180+2"]\n[Termination "Black won by resignation"]\n\n1. e4 *';
  assert.deepEqual(icons(getGameResultBadges(FEN, '0-1', pgn)), ['e8:crown', 'e1:flag']);
});

test('a loss on time shows a clock', () => {
  const pgn = '[TimeControl "180+2"]\n[Termination "Time forfeit"]\n\n1. e4 *';
  assert.deepEqual(icons(getGameResultBadges(FEN, '1-0', pgn)), ['e1:crown', 'e8:clock']);
  assert.deepEqual(icons(getGameResultBadges(FEN, '1-0', '', 'outoftime')), ['e1:crown', 'e8:clock']);
});

test('mate and draw', () => {
  assert.deepEqual(icons(getGameResultBadges(FEN, '1/2-1/2')), ['e1:½', 'e8:½']);
  assert.equal(getGameResultBadges(FEN, '*').length, 0);
  assert.equal(getGameResultBadges('R5k1/5ppp/8/8/8/8/8/6K1 b - - 1 1', '1-0')[1].glyph, '#');
});

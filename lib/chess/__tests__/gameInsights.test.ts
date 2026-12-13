import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  accuracyToPerformanceBadge,
  computeComparisonRadar,
  extractMoveClocks,
  getGameResultBadges,
} from '../gameInsights';
import type { GameInsightsData, GameReviewResult } from '../gameReview';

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

test('accuracyToPerformanceBadge maps accuracy tiers to move classification icons', () => {
  assert.equal(accuracyToPerformanceBadge(null), null);
  assert.equal(accuracyToPerformanceBadge(95), 'brilliant');
  assert.equal(accuracyToPerformanceBadge(88), 'great');
  assert.equal(accuracyToPerformanceBadge(80), 'best');
  assert.equal(accuracyToPerformanceBadge(70), 'good');
  assert.equal(accuracyToPerformanceBadge(60), 'inaccuracy');
  assert.equal(accuracyToPerformanceBadge(45), 'mistake');
  assert.equal(accuracyToPerformanceBadge(30), 'blunder');
});

test('extractMoveClocks formats PGN clock comments as m:ss', () => {
  const pgn = '1. e4 { [%clk 0:10:00] } e5 { [%clk 0:09:55] } 2. Nf3 { [%clk 0:01:05] }';
  assert.deepEqual(extractMoveClocks(pgn), ['10:00', '9:55', '1:05']);
  assert.deepEqual(extractMoveClocks('1. e4 e5'), []);
});

test('computeComparisonRadar produces 5 normalized axes for you and opponent', () => {
  const review = {
    whiteAccuracy: 85,
    blackAccuracy: 74,
    evalHistory: [20, 25, 30],
    positions: [],
    counts: { white: {}, black: {} },
    moves: [
      { ply: 0, moveNumber: 1, san: 'e4', from: 'e2', to: 'e4', turn: 'white', classification: 'book', evalBeforeCp: 20, evalAfterCp: 25, fenBefore: FEN, fenAfter: FEN, moveAccuracy: 95 },
      { ply: 1, moveNumber: 1, san: 'e5', from: 'e7', to: 'e5', turn: 'black', classification: 'mistake', evalBeforeCp: 25, evalAfterCp: 120, fenBefore: FEN, fenAfter: FEN, moveAccuracy: 50 },
    ],
  } as unknown as GameReviewResult;

  const insights = {
    openingName: null,
    openingEco: null,
    lastBookPly: 1,
    phases: {
      opening: { startPly: 1, endPly: 2, whiteAccuracy: 90, blackAccuracy: 70, userErrors: [] },
      middlegame: { startPly: 3, endPly: 4, whiteAccuracy: 84, blackAccuracy: 72, userErrors: [] },
      endgame: null,
    },
    costliestMove: null,
    longestThink: null,
    whiteRating: 1980,
    blackRating: 2067,
    whiteAcpl: 20,
    blackAcpl: 45,
    whiteAvgMoveTime: 8,
    blackAvgMoveTime: 12,
  } as unknown as GameInsightsData;

  const axes = computeComparisonRadar(review, insights, 'white');
  assert.equal(axes.length, 5);
  for (const a of axes) {
    assert.ok(a.you >= 0 && a.you <= 100);
    assert.ok(a.opponent >= 0 && a.opponent <= 100);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { mapChessComGame, mapLichessGame, type ChessComGame } from '../gameMapping';

const lichess = (over: Record<string, unknown> = {}) => ({
  id: 'abc',
  rated: true,
  variant: 'standard',
  speed: 'blitz',
  status: 'resign',
  winner: 'white',
  createdAt: Date.UTC(2026, 10, 2, 18, 30),
  players: { white: { user: { name: 'Ann' }, rating: 1800 }, black: { user: { name: 'Bob' }, rating: 1750 } },
  pgn: '1. e4 e5 1-0',
  ...over,
});

test('Lichess: finished standard games between people are kept with the right result', () => {
  const g = mapLichessGame(lichess())!;
  assert.equal(g.result, '1-0');
  assert.equal(g.timeControl, 'blitz');
  assert.equal(g.date, '2026-11-02');
  assert.equal(mapLichessGame(lichess({ winner: undefined, status: 'draw' }))!.result, '1/2-1/2');
  assert.equal(mapLichessGame(lichess({ winner: undefined, status: 'outoftime' }))!.result, '1/2-1/2');
});

test('Lichess: aborted, unfinished, variant and AI games are left out', () => {
  for (const status of ['aborted', 'noStart', 'started', 'created', 'unknownFinish']) {
    assert.equal(mapLichessGame(lichess({ status, winner: undefined })), null, status);
  }
  assert.equal(mapLichessGame(lichess({ variant: 'chess960' })), null);
  assert.equal(mapLichessGame(lichess({ variant: 'fromPosition' })), null);
  assert.equal(
    mapLichessGame(lichess({ players: { white: { user: { name: 'Ann' }, rating: 1800 }, black: { aiLevel: 5 } } })),
    null
  );
});

const chesscom = (white: string, black: string, over: Partial<ChessComGame> = {}): ChessComGame => ({
  url: 'https://www.chess.com/game/live/123',
  pgn: '1. e4 e5',
  time_control: '180+2',
  time_class: 'blitz',
  end_time: 1_780_000_000,
  rated: true,
  rules: 'chess',
  white: { username: 'Ann', rating: 1800, result: white },
  black: { username: 'Bob', rating: 1750, result: black },
  ...over,
});

test('Chess.com: decisive and drawn codes map to results', () => {
  assert.equal(mapChessComGame(chesscom('win', 'resigned'))!.result, '1-0');
  assert.equal(mapChessComGame(chesscom('timeout', 'win'))!.result, '0-1');
  assert.equal(mapChessComGame(chesscom('agreed', 'agreed'))!.result, '1/2-1/2');
  assert.equal(mapChessComGame(chesscom('timevsinsufficient', 'timevsinsufficient'))!.result, '1/2-1/2');
  assert.equal(mapChessComGame(chesscom('win', 'resigned'))!.termination, 'resigned');
});

test('Chess.com: variants, custom starts and unknown results are left out', () => {
  assert.equal(mapChessComGame(chesscom('win', 'resigned', { rules: 'chess960' })), null);
  assert.equal(mapChessComGame(chesscom('win', 'resigned', { initial_setup: '4k3/8/8/8/8/8/8/4K2R w K - 0 1' })), null);
  assert.equal(mapChessComGame(chesscom('unknown', 'unknown')), null);
});

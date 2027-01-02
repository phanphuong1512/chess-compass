import test from 'node:test';
import assert from 'node:assert/strict';
import type { ImportedGame } from '@/types/chess';
import { createCard } from '@/lib/fsrs/scheduler';
import { DEFAULT_SRS_SETTINGS } from '@/lib/fsrs/scheduler';
import { rateTry } from '../mistakeDeck';
import { evalsOfReview } from '../myGames';
import { summariseGame, type OpponentGameSummary, type PlyEval } from '../opponentScout';
import { buildSkillProfile } from '../skillProfile';

const PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1';
const raw = (id: string, over: Partial<ImportedGame> = {}): ImportedGame => ({ id, platform: 'pgn' as ImportedGame['platform'], white: 'A', black: 'B', result: '0-1', date: '2027-01-01', timeControl: '', pgn: PGN, ...over }) as ImportedGame;
// White is fine until 4.Nxe5? and 5.Nxf7??.
const CP = [30, 30, 30, 30, 30, 10, -160, -160, -700, -700, -750, -800, -900, -10000];
const evals: PlyEval[] = CP.map((cp) => ({ cp, mate: null }));
const game = (id: string, side: 'white' | 'black'): OpponentGameSummary => ({ ...summariseGame(raw(id), side)!, evals });

test('a stored game is read from the side that was played', () => {
  assert.equal(summariseGame(raw('x'), 'black')?.result, 'win');
  assert.equal(summariseGame(raw('x'), 'white')?.result, 'loss');
});

test('no analysed game gives no numbers', async () => {
  const p = await buildSkillProfile([{ ...game('a', 'white'), evals: null }]);
  assert.equal(p.games, 0);
  assert.ok(p.axes.every((a) => a.value === null));
  assert.deepEqual([p.accuracy, p.strengths, p.weaknesses], [null, [], []]);
});

test('the loser’s blunders become weaknesses, the winner converts', async () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const lost = await buildSkillProfile(ids.map((id) => game(id, 'white')));
  assert.ok(lost.weaknesses.length > 0);
  assert.equal(lost.weaknesses[0].games, 6);
  assert.ok(lost.weaknesses[0].avgLoss > 10);
  const won = await buildSkillProfile(ids.map((id) => game(id, 'black')));
  assert.deepEqual(won.conversion, { chances: 6, won: 6, rate: 100 });
  assert.equal(won.axes.find((a) => a.id === 'endgame')?.value, null);
  assert.ok(won.strengths.some((s) => s.id === 'conversion'));
  assert.ok(won.accuracy! > lost.accuracy!);
});

test('a stored review gives the best move with its promotion piece', () => {
  const [e] = evalsOfReview({ moves: [{ evalAfterCp: 55, bestMove: { from: 'a7', to: 'a8', san: 'a8=Q+', evalCp: 900 } }] } as never);
  assert.deepEqual(e, { cp: 55, mate: null, best: 'a7a8q' });
});

test('a mistake solved at once comes back after 1, 3, 7 days; help repeats the step; the answer resets it', () => {
  const day = 86_400_000;
  let now = Date.parse('2027-01-01T10:00:00Z');
  const gap = (outcome: 'clean' | 'helped' | 'shown') => {
    const next = rateTry(card, 'm', outcome, DEFAULT_SRS_SETTINGS, now)!;
    const days = Math.round((next.dueDate - now) / day);
    card = next;
    now = Math.max(now, next.dueDate);
    return days;
  };
  let card = createCard('m');
  card = { ...card, dueDate: now };
  assert.deepEqual([gap('clean'), gap('clean'), gap('clean')], [1, 3, 7]);
  assert.equal(gap('helped') <= 7, true);
  assert.equal(gap('shown') <= 1, true);
  assert.equal(gap('clean'), 1);
  assert.equal(rateTry({ ...card, dueDate: now + day }, 'm', 'clean', DEFAULT_SRS_SETTINGS, now), null);
});

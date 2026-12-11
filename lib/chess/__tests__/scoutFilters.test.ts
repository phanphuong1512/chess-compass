import test from 'node:test';
import assert from 'node:assert/strict';
import type { ImportedGame } from '@/types/chess';
import {
  DEFAULT_SCOUT_FILTERS,
  clockLabel,
  applyFilters,
  chessComMonthsFor,
  describeFilters,
  filtersProblem,
  lichessOptionsFor,
  normalizeFilters,
  timeClassOf,
  type ScoutFilters,
} from '../scoutFilters';
import { lichessGamesQuery } from '@/lib/api/lichess';

const NOW = Date.parse('2026-12-09T10:00:00Z');

const game = (over: Partial<ImportedGame>): ImportedGame => ({
  id: Math.random().toString(36).slice(2),
  platform: 'chesscom',
  pgn: '',
  white: 'a',
  black: 'b',
  result: '1-0',
  date: '2026-12-01',
  timeControl: '180+2',
  rated: true,
  ...over,
});

test('defaults: every time control, rated and casual, last 6 months', () => {
  assert.deepEqual(DEFAULT_SCOUT_FILTERS.timeClasses, ['bullet', 'blitz', 'rapid', 'classical', 'daily']);
  assert.equal(DEFAULT_SCOUT_FILTERS.gameType, 'all');
  assert.equal(DEFAULT_SCOUT_FILTERS.period, '6m');
  assert.equal(describeFilters(DEFAULT_SCOUT_FILTERS), 'All time controls · Rated and casual · Last 6 months');
});

test('timeClassOf reads Chess.com strings and Lichess speeds', () => {
  assert.equal(timeClassOf('60'), 'bullet');
  assert.equal(timeClassOf('180+2'), 'blitz');
  assert.equal(timeClassOf('600'), 'rapid');
  assert.equal(timeClassOf('1800+20'), 'classical');
  assert.equal(timeClassOf('1/86400'), 'daily');
  assert.equal(timeClassOf('correspondence'), 'daily');
  assert.equal(timeClassOf('ultraBullet'), 'bullet');
  assert.equal(timeClassOf('rapid'), 'rapid');
});

test('applyFilters keeps the selected speeds, game type and period', () => {
  const games = [
    game({ id: 'blitz-rated' }),
    game({ id: 'rapid-casual', timeControl: '600', rated: false }),
    game({ id: 'old', date: '2026-01-15' }),
    game({ id: 'daily', timeControl: '1/86400' }),
    game({ id: 'unknown-rated', rated: undefined }),
  ];
  const ids = (f: ScoutFilters) => applyFilters(games, f, NOW).map((g) => g.id);
  assert.deepEqual(ids(DEFAULT_SCOUT_FILTERS), ['blitz-rated', 'rapid-casual', 'daily', 'unknown-rated']);
  assert.deepEqual(ids({ ...DEFAULT_SCOUT_FILTERS, gameType: 'rated' }), ['blitz-rated', 'daily']);
  assert.deepEqual(ids({ ...DEFAULT_SCOUT_FILTERS, gameType: 'casual' }), ['rapid-casual']);
  assert.deepEqual(ids({ ...DEFAULT_SCOUT_FILTERS, timeClasses: ['daily'] }), ['daily']);
  assert.equal(ids({ ...DEFAULT_SCOUT_FILTERS, period: 'all' }).length, 5);
  assert.deepEqual(ids({ ...DEFAULT_SCOUT_FILTERS, period: 'custom', from: '2026-01-01', to: '2026-01-31' }), ['old']);
});

test('fetch plans follow the filters', () => {
  assert.equal(chessComMonthsFor(DEFAULT_SCOUT_FILTERS, NOW), 7);
  assert.equal(chessComMonthsFor({ ...DEFAULT_SCOUT_FILTERS, period: '1m' }, NOW), 2);
  assert.equal(chessComMonthsFor({ ...DEFAULT_SCOUT_FILTERS, period: 'all' }, NOW), 24);
  const all = lichessOptionsFor(DEFAULT_SCOUT_FILTERS, NOW);
  assert.equal(all.perfType, undefined);
  assert.equal(all.rated, 'any');
  const some = lichessOptionsFor({ ...DEFAULT_SCOUT_FILTERS, timeClasses: ['bullet', 'daily'], gameType: 'rated' }, NOW);
  assert.deepEqual(some.perfType, ['ultraBullet', 'bullet', 'correspondence']);
  const q = new URLSearchParams(lichessGamesQuery(100, some));
  assert.equal(q.get('perfType'), 'ultraBullet,bullet,correspondence');
  assert.equal(q.get('rated'), 'true');
  assert.ok(Number(q.get('since')) < NOW);
  assert.equal(new URLSearchParams(lichessGamesQuery(100, all)).get('rated'), null);
  assert.equal(new URLSearchParams(lichessGamesQuery(50)).get('rated'), 'true', 'other callers keep rated-only');
});

test('normalizeFilters and filtersProblem guard bad input', () => {
  assert.deepEqual(normalizeFilters(null), DEFAULT_SCOUT_FILTERS);
  const n = normalizeFilters({ timeClasses: ['blitz', 'nope'], gameType: 'x', period: 'custom', from: '2026-02-01', to: 'bad' });
  assert.deepEqual(n.timeClasses, ['blitz']);
  assert.equal(n.gameType, 'all');
  assert.equal(n.to, null);
  assert.equal(filtersProblem({ ...DEFAULT_SCOUT_FILTERS, timeClasses: [] }), 'Pick at least one time control.');
  assert.ok(filtersProblem({ ...DEFAULT_SCOUT_FILTERS, period: 'custom', from: '2026-03-01', to: '2026-02-01' }));
  assert.equal(filtersProblem(DEFAULT_SCOUT_FILTERS), null);
});

test('6m period uses a fixed 180-day window', () => {
  const dayIso = (daysAgo: number) => new Date(NOW - daysAgo * 86_400_000).toISOString().slice(0, 10);
  const games = [
    game({ id: 'inside-179d', date: dayIso(179) }),
    game({ id: 'outside-182d', date: dayIso(182) }),
  ];
  const ids = applyFilters(games, { ...DEFAULT_SCOUT_FILTERS, period: '6m' }, NOW).map((g) => g.id);
  assert.deepEqual(ids, ['inside-179d']);
});

test('clockLabel writes clocks as minutes+increment', () => {
  assert.equal(clockLabel('600'), '10+0');
  assert.equal(clockLabel('180+2'), '3+2');
  assert.equal(clockLabel('30'), '½+0');
  assert.equal(clockLabel('90+1'), '1.5+1');
  assert.equal(clockLabel('rapid'), null);
  assert.equal(clockLabel('1/86400'), null);
  assert.equal(clockLabel(undefined), null);
});

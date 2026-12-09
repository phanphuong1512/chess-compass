import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveMonth, archivesInWindow, fetchChessComGames } from '../chesscom';
import { fetchLichessGames, lichessGamesQuery } from '../lichess';
import type { ChessComGame } from '../gameMapping';

const BASE = 'https://api.chess.com/pub/player/ann/games';
const months = ['2023/11', '2024/01', '2024/12', '2025/06', '2025/12'].map((m) => `${BASE}/${m}`);

test('archiveMonth reads year and month from the URL', () => {
  assert.deepEqual(archiveMonth(`${BASE}/2025/03`), { year: 2025, month: 3 });
  assert.equal(archiveMonth('https://example.com/x'), null);
});

test('archivesInWindow picks months by date, newest first, whatever the gaps', () => {
  const since = Date.UTC(2024, 0, 15); // mid January 2024: January still counts
  const until = Date.UTC(2025, 5, 30);
  assert.deepEqual(archivesInWindow(months, since, until), [`${BASE}/2025/06`, `${BASE}/2024/12`, `${BASE}/2024/01`]);
  assert.deepEqual(archivesInWindow(months, null, null)[0], `${BASE}/2025/12`);
  assert.equal(archivesInWindow(months, null, null).length, 5);
});

const game = (i: number, endTime: number): ChessComGame => ({
  url: `https://www.chess.com/game/live/${i}`,
  pgn: '1. e4 e5',
  time_control: '180+2',
  time_class: 'blitz',
  end_time: endTime,
  rated: true,
  rules: 'chess',
  white: { username: 'Ann', rating: 1800, result: 'win' },
  black: { username: 'Bob', rating: 1750, result: 'resigned' },
});

function mockFetch(handler: (url: string) => Response | Promise<Response>) {
  const original = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    return handler(url);
  }) as typeof fetch;
  return { calls, restore: () => (globalThis.fetch = original) };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('Chess.com: every game of a two-year window, not a fixed count', async () => {
  // 24 months with 60 games each.
  const archives: string[] = [];
  for (let k = 0; k < 24; k++) {
    const d = new Date(Date.UTC(2024, k, 1));
    archives.push(`${BASE}/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  const m = mockFetch((url) => {
    if (url.endsWith('/archives')) return json({ archives });
    const at = archiveMonth(url)!;
    const start = Date.UTC(at.year, at.month - 1, 2) / 1000;
    return json({ games: Array.from({ length: 60 }, (_, i) => game(at.year * 1000 + at.month * 60 + i, start + i * 3600)) });
  });
  try {
    const games = await fetchChessComGames('Ann', 2, { since: Date.UTC(2024, 0, 1), until: Date.UTC(2025, 11, 31) });
    assert.equal(games.length, 24 * 60);
    assert.ok(games[0].date >= games[games.length - 1].date, 'newest first');

    const capped = await fetchChessComGames('Ann', 2, { since: Date.UTC(2024, 0, 1), until: null, max: 100 });
    assert.equal(capped.length, 100);
  } finally {
    m.restore();
  }
});

test('Chess.com: a rate-limited month is retried, not silently dropped', async () => {
  let tries = 0;
  const m = mockFetch((url) => {
    if (url.endsWith('/archives')) return json({ archives: [`${BASE}/2025/12`] });
    tries++;
    return tries === 1 ? json({}, 429) : json({ games: [game(1, Date.UTC(2025, 11, 5) / 1000)] });
  });
  try {
    const games = await fetchChessComGames('Ann', 2, { since: null, until: null });
    assert.equal(games.length, 1);
    assert.equal(tries, 2);
  } finally {
    m.restore();
  }
});

test('Lichess: no max means the whole window; the stream reports progress', async () => {
  assert.equal(new URLSearchParams(lichessGamesQuery(null, {})).get('max'), null);
  assert.equal(new URLSearchParams(lichessGamesQuery(300, {})).get('max'), '300');

  const line = (i: number) =>
    JSON.stringify({
      id: `g${i}`,
      rated: true,
      variant: 'standard',
      speed: 'blitz',
      status: 'resign',
      winner: 'white',
      createdAt: Date.UTC(2025, 0, 1) + i * 60_000,
      players: { white: { user: { name: 'Ann' }, rating: 1800 }, black: { user: { name: 'Bob' }, rating: 1750 } },
      pgn: '1. e4 e5 1-0',
    }) + '\n';
  const body = Array.from({ length: 250 }, (_, i) => line(i)).join('');
  // Split mid-line so the reader has to join chunks.
  const chunks = [body.slice(0, 1000), body.slice(1000, 30_000), body.slice(30_000)];
  const m = mockFetch(
    () =>
      new Response(
        new ReadableStream({
          start(c) {
            for (const ch of chunks) c.enqueue(new TextEncoder().encode(ch));
            c.close();
          },
        }),
        { status: 200 }
      )
  );
  const seen: number[] = [];
  try {
    const games = await fetchLichessGames('Ann', null, { onProgress: (n) => seen.push(n) });
    assert.equal(games.length, 250);
    assert.equal(seen[seen.length - 1], 250);
    assert.ok(!m.calls[0].includes('max='));
  } finally {
    m.restore();
  }
});

test('Scout: a game limit that cut the period is reported; "all" asks Lichess for the whole window', async () => {
  const { fetchAndIndexOpponent } = await import('@/lib/chess/opponentScout');
  const { DEFAULT_SCOUT_FILTERS } = await import('@/lib/chess/scoutFilters');
  const now = Date.UTC(2026, 11, 9);
  const row = (i: number) =>
    JSON.stringify({
      id: `g${i}`,
      rated: true,
      variant: i % 5 === 0 ? 'chess960' : 'standard',
      speed: 'blitz',
      status: 'resign',
      winner: 'white',
      createdAt: now - i * 3_600_000,
      players: { white: { user: { name: 'Ann' }, rating: 1800 }, black: { user: { name: 'Bob' }, rating: 1750 } },
      pgn: '1. e4 e5 1-0',
    });
  const m = mockFetch((url) => {
    if (url.includes('/api/user/')) return json({ id: 'ann', username: 'Ann', perfs: {} });
    const max = new URL(url).searchParams.get('max');
    // The player has 400 games in the window.
    const n = Math.min(400, max ? Number(max) : 400);
    return new Response(Array.from({ length: n }, (_, i) => row(i)).join('\n'), { status: 200 });
  });
  const filters = { ...DEFAULT_SCOUT_FILTERS, period: '2y' as const };
  try {
    const capped = await fetchAndIndexOpponent('lichess', 'Ann', 'all', { filters, maxGames: 100, now });
    assert.equal(capped.games.length, 80);
    assert.equal(capped.limitReached, 100);

    const all = await fetchAndIndexOpponent('lichess', 'Ann', 'all', { filters, maxGames: null, now });
    assert.equal(all.games.length, 320);
    assert.equal(all.limitReached, undefined);
    assert.ok(m.calls.filter((u) => u.includes('/games/user/'))[1].includes('max=5000'));
  } finally {
    m.restore();
  }
});

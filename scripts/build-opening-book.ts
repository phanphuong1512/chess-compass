/**
 * Builds public/data/opening-book.json from the Lichess Masters explorer: real game counts and
 * results for every position reached in at least MIN_GAMES master games, up to MAX_PLY plies.
 * Responses are cached in scripts/library/.cache (git-ignored), so reruns are cheap.
 *
 *   npx tsx scripts/build-opening-book.ts
 *
 * Output format, one entry per position keyed by the first four FEN fields:
 *   { "<epd>": [white, draws, black, [[san, uci, white, draws, black, averageRating], ...]] }
 */
import { Chess } from 'chess.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { masters } from './library/sources';

const MIN_GAMES = Number(process.env.BOOK_MIN_GAMES ?? 400);
const MAX_PLY = Number(process.env.BOOK_MAX_PLY ?? 24);
const OUT = join(import.meta.dirname, '..', 'public', 'data', 'opening-book.json');

type MoveRow = [string, string, number, number, number, number];
type Entry = [number, number, number, MoveRow[]];

const epd = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

async function main() {
  const book: Record<string, Entry> = {};
  const queue: Array<{ fen: string; ply: number }> = [{ fen: new Chess().fen(), ply: 0 }];
  let fetched = 0;
  while (queue.length > 0) {
    const { fen, ply } = queue.shift()!;
    const key = epd(fen);
    if (book[key]) continue;
    const res = await masters(fen);
    fetched++;
    if (!res) continue;
    const rows: MoveRow[] = res.moves.map((m) => [
      m.san,
      m.uci,
      m.white,
      m.draws,
      m.black,
      (m as { averageRating?: number }).averageRating ?? 0,
    ]);
    book[key] = [res.white, res.draws, res.black, rows];
    if (fetched % 200 === 0) process.stderr.write(`  ${fetched} positions, queue ${queue.length}\n`);
    if (ply >= MAX_PLY) continue;
    for (const m of res.moves) {
      if (m.white + m.draws + m.black < MIN_GAMES) continue;
      const c = new Chess(fen);
      try {
        c.move({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), promotion: m.uci[4] });
      } catch {
        // Castling is given as king-takes-rook in some APIs; fall back to SAN.
        try {
          c.move(m.san);
        } catch {
          continue;
        }
      }
      if (!book[epd(c.fen())]) queue.push({ fen: c.fen(), ply: ply + 1 });
    }
  }
  mkdirSync(join(OUT, '..'), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ source: 'Lichess Masters explorer', minGames: MIN_GAMES, maxPly: MAX_PLY, builtAt: new Date().toISOString().slice(0, 10), positions: book }));
  process.stderr.write(`done: ${Object.keys(book).length} positions -> ${OUT}\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

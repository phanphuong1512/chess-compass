import test from 'node:test';
import assert from 'node:assert/strict';
import type { ExplorerResult } from '@/types/chess';
import { RepertoireDAG, STARTING_FEN } from '../dag';
import { rankPositionMoves } from '../chessbookBuilder';
import {
  analyzeMoveHeuristics,
  computeHeatmapSquares,
  enrichCandidatesWithChessFlareMetrics,
} from '../chessflareHeuristics';
import type { PositionEngineEval } from '../stockfish';

// A position far outside any opening book.
const OUT_OF_BOOK = 'r3k2r/pp3ppp/2n1b3/3q4/3P4/2N2N2/PP3PPP/R2QR1K1 w kq - 0 14';

const explorer: ExplorerResult = {
  white: 600,
  draws: 300,
  black: 100,
  moves: [
    { uci: 'e2e4', san: 'e4', white: 450, draws: 200, black: 50, averageRating: 2000 },
    { uci: 'd2d4', san: 'd4', white: 150, draws: 100, black: 50, averageRating: 2000 },
  ],
};

test('candidates use measured games and never default results', () => {
  const dag = new RepertoireDAG();
  const list = rankPositionMoves(STARTING_FEN, 1, 'white', dag, 'rep', explorer, '1600-1800', null);
  const e4 = list.find((m) => m.san === 'e4');
  assert.ok(e4);
  assert.equal(e4.totalGames, 700);
  assert.equal(Math.round(e4.playRatePct), 70);
  for (const m of list.filter((c) => c.totalGames === 0)) {
    assert.equal(m.whiteWinPct + m.drawPct + m.blackWinPct, 0, `${m.san} has invented results`);
    assert.equal(m.evalCp, undefined, `${m.san} has an eval without the engine`);
  }
});

test('out of book without the engine: no candidates are invented', () => {
  const dag = new RepertoireDAG();
  assert.deepEqual(rankPositionMoves(OUT_OF_BOOK, 0, 'white', dag, 'rep', null, '1600-1800', null), []);
});

test('out of book with the engine: only engine lines become candidates', () => {
  const dag = new RepertoireDAG();
  const engine: PositionEngineEval = {
    fen: OUT_OF_BOOK,
    scoreCp: 30,
    depth: 20,
    source: 'local-stockfish',
    topLines: [
      { pvIndex: 1, moveUci: 'a2a3', moveSan: 'a3', scoreCp: 30, cp: 30, mate: null },
      { pvIndex: 2, moveUci: 'h2h3', moveSan: 'h3', scoreCp: 10, cp: 10, mate: null },
    ],
  };
  const list = rankPositionMoves(OUT_OF_BOOK, 0, 'white', dag, 'rep', null, '1600-1800', engine);
  assert.deepEqual(list.map((m) => m.san).sort(), ['a3', 'h3']);

  const enriched = enrichCandidatesWithChessFlareMetrics(list, OUT_OF_BOOK, 1800, dag, 'rep', 'white', engine, null);
  for (const m of enriched) assert.equal(m.humanProbabilityPct, null);
  assert.equal(enriched.find((m) => m.san === 'a3')?.heuristic.quality, 'best');
  assert.equal(enriched.find((m) => m.san === 'h3')?.heuristic.quality, 'good');
});

test('probability is the share of games among the listed moves', () => {
  const dag = new RepertoireDAG();
  const list = rankPositionMoves(STARTING_FEN, 1, 'black', dag, 'rep', explorer, '1600-1800', null);
  const enriched = enrichCandidatesWithChessFlareMetrics(list, STARTING_FEN, 1800, dag, 'rep', 'black', null, explorer);
  assert.equal(enriched.find((m) => m.san === 'e4')?.humanProbabilityPct, 70);
  assert.equal(enriched.find((m) => m.san === 'd4')?.humanProbabilityPct, 30);
});

test('move quality is unknown without an engine evaluation', () => {
  const a = analyzeMoveHeuristics({ fen: STARTING_FEN, sanOrUci: 'e4', rankIndex: 0 });
  assert.equal(a.quality, null);
  const b = analyzeMoveHeuristics({ fen: STARTING_FEN, sanOrUci: 'e4', rankIndex: 3, isEngineBest: true });
  assert.equal(b.quality, 'best');
});

test('heatmap labels only engine-scored moves and immediate mates', () => {
  assert.deepEqual(computeHeatmapSquares(STARTING_FEN, null, null, []), []);
  const mateFen = '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1';
  const tags = computeHeatmapSquares(mateFen, 'a1', null, []);
  assert.deepEqual(tags.map((t) => t.square), ['a8']);
});

test('coverage is unknown without game data, never 100%', async () => {
  const { computeRepertoireCoverage, formatCoverage } = await import('../chessbookBuilder');
  const { setOpeningBook } = await import('../openings');
  setOpeningBook(null);
  const dag = new RepertoireDAG();
  dag.addMove(STARTING_FEN, 'e4', 'rep');
  const report = computeRepertoireCoverage(dag, 'rep', 'white', 50);
  assert.equal(report.coveragePercent, null);
  assert.equal(formatCoverage(report), '—');
});

test('coverage is measured from real reply frequencies', async () => {
  const { Chess } = await import('chess.js');
  const { computeRepertoireCoverage } = await import('../chessbookBuilder');
  const { fenToNodeId } = await import('../dag');
  const dag = new RepertoireDAG();
  dag.addMove(STARTING_FEN, 'e4', 'rep');
  const afterE4 = new Chess();
  afterE4.move('e4');
  // Black answers 1...e5 in 60% and 1...c5 in 40% of games; only 1...e5 has a prepared reply.
  dag.addMove(afterE4.fen(), 'e5', 'rep');
  const afterE5 = new Chess(afterE4.fen());
  afterE5.move('e5');
  dag.addMove(afterE5.fen(), 'Nf3', 'rep');
  const cache = new Map<string, ExplorerResult>([
    [
      fenToNodeId(afterE4.fen()),
      {
        white: 500,
        draws: 300,
        black: 200,
        moves: [
          { uci: 'e7e5', san: 'e5', white: 300, draws: 180, black: 120, averageRating: 2000 },
          { uci: 'c7c5', san: 'c5', white: 200, draws: 120, black: 80, averageRating: 2000 },
        ],
      },
    ],
  ]);
  const report = computeRepertoireCoverage(dag, 'rep', 'white', 2, '1600-1800', cache);
  assert.equal(report.biggestGap?.lastOpponentSan, 'c5');
  assert.ok(report.coveragePercent !== null && report.coveragePercent < 100);
});

test('the saved Masters book gives real counts and measurable coverage', async () => {
  const { readFileSync } = await import('node:fs');
  const path = await import('node:path');
  const { setOpeningBook, getMasterBookData } = await import('../openings');
  const { computeRepertoireCoverage } = await import('../chessbookBuilder');
  const book = JSON.parse(readFileSync(path.join(__dirname, '..', '..', '..', 'public', 'data', 'opening-book.json'), 'utf8'));
  setOpeningBook(book);
  try {
    const start = getMasterBookData(STARTING_FEN);
    assert.ok(start && start.white + start.draws + start.black > 1_000_000);
    assert.equal(start.moves[0].san, 'e4');
    const dag = new RepertoireDAG();
    dag.addMove(STARTING_FEN, 'e4', 'rep');
    const report = computeRepertoireCoverage(dag, 'rep', 'white', 50);
    assert.ok(report.coveragePercent !== null && report.coveragePercent < 50, `coverage ${report.coveragePercent}`);
    assert.ok(report.gaps.length > 0);
  } finally {
    setOpeningBook(null);
  }
});

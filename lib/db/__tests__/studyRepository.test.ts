import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../sqliteAdapter';
import type { D1DatabaseLike } from '../d1';
import {
  deleteEdges,
  deleteRepertoire,
  getGraph,
  getStudyRev,
  insertDeviations,
  listCardsPage,
  listEdgesPage,
  listDeviations,
  listRepertoires,
  recordMoves,
  RepertoireNotFoundError,
  setDeviationTraining,
  StudyValidationError,
  updateEdges,
  upsertCard,
  upsertCards,
  upsertRepertoire,
  type RevOut,
} from '../studyRepository';
import { STARTING_FEN } from '../../chess/dag';

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', '..', 'migrations');
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const AFTER_E4_E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let DatabaseSync: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch {
  // node:sqlite needs Node >= 22.13
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function freshDb(beforeOwnership?: (raw: any) => void): D1DatabaseLike {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    if (file.startsWith('0001') && beforeOwnership) beforeOwnership(raw);
    raw.exec(readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  return wrapNodeSqlite(raw);
}

describe('study repository (D1 schema from migrations/)', { skip: !DatabaseSync && 'node:sqlite unavailable' }, () => {
  test('migration keeps existing rows as __legacy__', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let legacyRaw: any;
    const db = freshDb((raw) => {
      raw.exec(`INSERT INTO study_nodes (id, fen, created_at) VALUES ('n1', 'f1', 1), ('n2', 'f2', 1);
        INSERT INTO study_edges (from_node_id, to_node_id, san, uci, repertoire_id, created_at)
          VALUES ('n1', 'n2', 'e4', 'e2e4', 'rep_vienna', 1);
        INSERT INTO study_cards (id, node_id, repertoire_id, due_date) VALUES ('card_n2_rep_vienna', 'n2', 'rep_vienna', 1);
        INSERT INTO study_review_logs (card_id, rating, state, stability, difficulty, reviewed_at)
          VALUES ('card_n2_rep_vienna', 3, 'review', 2, 5, 1);
        INSERT INTO study_deviations (game_id, platform, player_username, player_color, deviation_ply, played_move, position_fen, repertoire_id, created_at)
          VALUES ('g1', 'lichess', 'me', 'white', 3, 'Nf3', 'f', 'rep_vienna', 1);`);
      legacyRaw = raw;
    });
    const legacy = await listRepertoires(db, '__legacy__');
    assert.deepEqual(legacy.map((r) => r.id).sort(), ['rep_black_sicilian', 'rep_vienna', 'rep_white_e4']);
    const graph = await getGraph(db, '__legacy__', 'rep_vienna');
    assert.equal(graph.edges.length, 1);
    assert.equal(graph.cards.length, 1);
    assert.equal((await listRepertoires(db, 'alice')).length, 0);
    assert.equal((await listDeviations(db, '__legacy__')).length, 1);
    const logs = legacyRaw.prepare("SELECT user_id FROM study_review_logs").all();
    assert.deepEqual(logs.map((r: { user_id: string }) => r.user_id), ['__legacy__']);
    assert.equal(legacyRaw.prepare("SELECT name FROM sqlite_master WHERE name LIKE '_old_%'").all().length, 0);
  });

  test('two users can own the same repertoire id without seeing each other', async () => {
    const db = freshDb();
    await upsertRepertoire(db, 'alice', { id: 'rep_vienna', name: 'Alice Vienna', color: 'white' });
    await upsertRepertoire(db, 'bob', { id: 'rep_vienna', name: 'Bob Vienna', color: 'white' });
    await recordMoves(db, 'alice', 'rep_vienna', [{ fromFen: STARTING_FEN, san: 'e4', toFen: AFTER_E4 }]);

    assert.deepEqual((await listRepertoires(db, 'alice')).map((r) => r.name), ['Alice Vienna']);
    assert.deepEqual((await listRepertoires(db, 'bob')).map((r) => r.name), ['Bob Vienna']);
    assert.equal((await getGraph(db, 'bob')).edges.length, 0);
    assert.equal((await getGraph(db, 'bob')).nodes.length, 0, 'nodes of other users are not returned');
    assert.equal((await getGraph(db, 'alice')).edges.length, 1);
  });

  test('one user cannot change or delete another user\'s data', async () => {
    const db = freshDb();
    await upsertRepertoire(db, 'alice', { id: 'r1', name: 'Mine', color: 'black' });
    await recordMoves(db, 'alice', 'r1', [{ fromFen: STARTING_FEN, san: 'e4' }]);
    await insertDeviations(db, 'alice', [
      {
        gameId: 'g1', platform: 'lichess', playerUsername: 'a', playerColor: 'black', deviationPly: 2,
        playedMove: 'e5', preparedMove: 'c5', positionFen: AFTER_E4, isOpponentDeviation: false,
        repertoireId: 'r1', addedToTraining: false, createdAt: 1,
      },
    ]);
    const [dev] = await listDeviations(db, 'alice');

    await deleteRepertoire(db, 'bob', 'r1');
    await updateEdges(db, 'bob', [{ fromNodeId: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', san: 'e4', repertoireId: 'r1', sortOrder: 9 }]);
    await deleteEdges(db, 'bob', 'r1', [{ fromNodeId: 'x', toNodeId: 'y', san: 'e4' }]);
    await setDeviationTraining(db, 'bob', dev.id, true);
    await assert.rejects(() => recordMoves(db, 'bob', 'r1', [{ fromFen: STARTING_FEN, san: 'd4' }]), RepertoireNotFoundError);
    await assert.rejects(
      () => upsertCard(db, 'bob', { id: 'card_x_r1', nodeId: 'x', repertoireId: 'r1', state: 'review', stability: 1, difficulty: 1, reps: 1, lapses: 0, dueDate: 1 }),
      RepertoireNotFoundError
    );

    const graph = await getGraph(db, 'alice');
    assert.equal((await listRepertoires(db, 'alice')).length, 1);
    assert.equal(graph.edges.length, 1);
    assert.equal(graph.edges[0].sortOrder, 0);
    assert.equal((await listDeviations(db, 'alice'))[0].addedToTraining, false);
  });

  test('illegal or mismatched moves are rejected and nothing is stored', async () => {
    const db = freshDb();
    await upsertRepertoire(db, 'alice', { id: 'r1', name: 'Mine', color: 'white' });
    await assert.rejects(() => recordMoves(db, 'alice', 'r1', [{ fromFen: STARTING_FEN, san: 'e5' }]), StudyValidationError);
    await assert.rejects(
      () => recordMoves(db, 'alice', 'r1', [{ fromFen: STARTING_FEN, san: 'e4', toFen: AFTER_E4_E5 }]),
      StudyValidationError
    );
    assert.equal((await getGraph(db, 'alice')).edges.length, 0);
  });

  test('sibling moves get increasing sort order; deleting a repertoire removes its data', async () => {
    const db = freshDb();
    await upsertRepertoire(db, 'alice', { id: 'r1', name: 'Mine', color: 'white' });
    await recordMoves(db, 'alice', 'r1', [{ fromFen: STARTING_FEN, san: 'e4' }]);
    await recordMoves(db, 'alice', 'r1', [{ fromFen: STARTING_FEN, san: 'd4' }]);
    const { edges, cards } = await getGraph(db, 'alice', 'r1');
    assert.deepEqual(edges.map((e) => [e.san, e.sortOrder]), [['e4', 0], ['d4', 1]]);
    assert.equal(cards.length, 2);

    await upsertCard(db, 'alice', { ...cards[0], reps: 1, state: 'review' }, { rating: 3, reviewedAt: 5 });
    await deleteRepertoire(db, 'alice', 'r1');
    const after = await getGraph(db, 'alice');
    assert.equal(after.edges.length + after.cards.length, 0);
  });

  test('a card batch is written in one go, or not at all when a repertoire is unknown', async () => {
    const db = freshDb();
    await upsertRepertoire(db, 'alice', { id: 'r1', name: 'Mine', color: 'white' });
    await recordMoves(db, 'alice', 'r1', [{ fromFen: STARTING_FEN, san: 'e4' }]);
    await recordMoves(db, 'alice', 'r1', [{ fromFen: STARTING_FEN, san: 'd4' }]);
    const { cards } = await getGraph(db, 'alice', 'r1');

    const saved = await upsertCards(db, 'alice', [
      { card: { ...cards[0], reps: 1, state: 'review' }, log: { rating: 3, reviewedAt: 5 } },
      { card: { ...cards[1], reps: 2, state: 'review' } },
    ]);
    assert.deepEqual(saved.map((c) => c.reps), [1, 2]);

    const ghost = { ...cards[0], id: 'card_x_r9', nodeId: 'x', repertoireId: 'r9' };
    await assert.rejects(
      () => upsertCards(db, 'alice', [{ card: { ...cards[0], reps: 7 } }, { card: ghost }]),
      RepertoireNotFoundError
    );
    const after = (await getGraph(db, 'alice', 'r1')).cards;
    assert.deepEqual(after.map((c) => c.reps).sort(), [1, 2]);
    await assert.rejects(() => upsertCards(db, 'alice', []), StudyValidationError);
  });

  test('upsert keeps created_at and rejects bad input', async () => {
    const db = freshDb();
    await upsertRepertoire(db, 'alice', { id: 'r1', name: 'A', color: 'white', createdAt: 100 });
    await upsertRepertoire(db, 'alice', { id: 'r1', name: 'B', color: 'white', createdAt: 999 });
    const [rep] = await listRepertoires(db, 'alice');
    assert.equal(rep.name, 'B');
    assert.equal(rep.createdAt, 100);
    await assert.rejects(() => upsertRepertoire(db, 'alice', { id: 'r2', name: 'x', color: 'red' }), StudyValidationError);
  });

  test('recordMoves and getGraph batch D1 subrequests well below Cloudflare Free Tier 50-subrequest cap', async () => {
    const baseDb = freshDb();
    let subrequests = 0;
    const rawStmtMap = new WeakMap<object, ReturnType<typeof baseDb.prepare>>();
    const countingDb: D1DatabaseLike = {
      prepare(query: string) {
        const stmt = baseDb.prepare(query);
        const wrapped = {
          bind(...args: unknown[]) {
            stmt.bind(...args);
            return wrapped;
          },
          async all<T = unknown>() {
            subrequests++;
            return stmt.all<T>();
          },
          async run<T = unknown>() {
            subrequests++;
            return stmt.run<T>();
          },
          async first<T = unknown>(col?: string) {
            subrequests++;
            return stmt.first<T>(col);
          },
        };
        rawStmtMap.set(wrapped, stmt);
        return wrapped;
      },
      async batch(statements) {
        subrequests++;
        return baseDb.batch(statements.map((s) => rawStmtMap.get(s) ?? s));
      },
      exec(q) {
        return baseDb.exec(q);
      },
    };

    await upsertRepertoire(baseDb, 'alice', { id: 'r1', name: 'Sicilian', color: 'black' });

    const { Chess } = await import('chess.js');
    const c = new Chess();
    const line = ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3', 'Be7', 'Qd2', 'O-O', 'O-O-O', 'Nbd7'];
    const moves = line.map((san, idx) => {
      const fromFen = c.fen();
      c.move(san);
      return { fromFen, toFen: c.fen(), san, sortOrder: idx };
    });

    subrequests = 0;
    const saved = await recordMoves(countingDb, 'alice', 'r1', moves);
    assert.equal(saved.length, 20);
    assert.ok(subrequests <= 5, `expected <= 5 D1 subrequests for 20 moves, got ${subrequests}`);

    subrequests = 0;
    const graph = await getGraph(countingDb, 'alice', 'r1');
    assert.equal(graph.edges.length, 20);
    assert.ok(subrequests <= 2, `expected getGraph in at most 2 batched D1 subrequests, got ${subrequests}`);
  });

  test('graph pages, revision bumps and card clean-up after deleting a move', async () => {
    const db = freshDb();
    await db
      .prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)')
      .bind('alice', 'a@example.com', 'A', '', 1, 1)
      .run();
    await upsertRepertoire(db, 'alice', { id: 'r1', name: 'Sicilian', color: 'black' });
    assert.equal(await getStudyRev(db, 'alice'), 0);

    const { Chess } = await import('chess.js');
    const c = new Chess();
    const moves = ['e4', 'c5', 'Nf3', 'd6', 'd4'].map((san, idx) => {
      const fromFen = c.fen();
      c.move(san);
      return { fromFen, toFen: c.fen(), san, sortOrder: idx };
    });
    const rev: RevOut = {};
    const count = await recordMoves(db, 'alice', 'r1', moves, { returnEdges: false, rev });
    assert.equal(count.length, 5);
    assert.equal(rev.value, 1);
    assert.equal(await getStudyRev(db, 'alice'), 1);

    // Pages of 2 cover all 5 moves in id order, each with the positions it touches.
    const seen: number[] = [];
    let after: number | null = 0;
    let pages = 0;
    while (after !== null) {
      const page = await listEdgesPage(db, 'alice', 'r1', after, 2);
      for (const e of page.edges) {
        seen.push(Number(e.id));
        assert.ok(page.nodes.some((n) => n.id === e.toNodeId));
        assert.ok(page.nodes.some((n) => n.id === e.fromNodeId));
      }
      after = page.next;
      pages++;
    }
    assert.equal(seen.length, 5);
    assert.deepEqual(seen, [...seen].sort((a, b) => a - b));
    assert.equal(pages, 3);
    const cards = await listCardsPage(db, 'alice', '', 3);
    assert.equal(cards.cards.length, 3);
    const rest = await listCardsPage(db, 'alice', cards.next, 3);
    assert.equal(rest.cards.length, 2);
    assert.equal(rest.next, null);

    // Deleting the last move removes its card; the others stay.
    const graph = await getGraph(db, 'alice', 'r1');
    const last = graph.edges.find((e) => e.san === 'd4')!;
    const delRev: RevOut = {};
    await deleteEdges(db, 'alice', 'r1', [last], delRev);
    assert.equal(delRev.value, 2);
    const after2 = await getGraph(db, 'alice', 'r1');
    assert.equal(after2.edges.length, 4);
    assert.equal(after2.cards.some((card) => card.nodeId === last.toNodeId), false);
    assert.equal(after2.cards.length, 4);
  });

  test('XP already earned stays when the reviewed lines are deleted', async () => {
    const db = freshDb();
    await upsertRepertoire(db, 'alice', { id: 'r1', name: 'Sicilian', color: 'black' });
    const now = Date.now();
    await upsertCards(db, 'alice', [
      {
        card: { id: 'card_x_r1', nodeId: 'x', repertoireId: 'r1', state: 'review', stability: 1, difficulty: 5, reps: 1, lapses: 0, dueDate: now },
        log: { rating: 3, reviewedAt: now },
      },
    ]);
    const xp = () => db.prepare('SELECT SUM(counted) AS n FROM study_xp_days WHERE user_id = ?').bind('alice').first<{ n: number }>();
    assert.equal(Number((await xp())?.n), 1);
    await deleteRepertoire(db, 'alice', 'r1');
    assert.equal(Number((await xp())?.n), 1);
  });
});

import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../sqliteAdapter';
import type { D1DatabaseLike } from '../d1';
import { loadAdminRawData } from '../adminRepository';
import { recordMoves, upsertCard, upsertRepertoire } from '../studyRepository';
import { STARTING_FEN } from '../../chess/dag';
import { createCard } from '../../fsrs/scheduler';

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', '..', 'migrations');
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let DatabaseSync: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch {
  // node:sqlite needs Node >= 22.13
}

function freshDb(): D1DatabaseLike {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  return wrapNodeSqlite(raw);
}

describe(
  'admin repository (D1 schema from migrations/)',
  { skip: !DatabaseSync && 'node:sqlite unavailable' },
  () => {
    test('loads cross-user metrics while excluding __legacy__ rows', async () => {
      const db = freshDb();
      const now = Date.now();

      await db
        .prepare(
          'INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .bind('alice', 'alice@example.com', 'Alice', '', now - 5000, now - 1000)
        .run();
      await db
        .prepare(
          'INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .bind('bob', 'bob@example.com', 'Bob', '', now - 3000, now - 2000)
        .run();

      await upsertRepertoire(db, 'alice', { id: 'rep_x', name: 'Alice Vienna', color: 'white' });
      await recordMoves(db, 'alice', 'rep_x', [{ fromFen: STARTING_FEN, san: 'e4', toFen: AFTER_E4 }]);

      const card = createCard(AFTER_E4, 'rep_x');
      await upsertCard(db, 'alice', card, {
        cardId: card.id,
        rating: 3,
        state: 'review',
        stability: 1,
        difficulty: 5,
        reviewedAt: now - 500,
      });

      await db
        .prepare(
          'INSERT OR IGNORE INTO study_repertoires (user_id, id, name, color, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .bind('__legacy__', 'rep_legacy_extra', 'Legacy', 'black', '', now - 10_000, now - 10_000)
        .run();

      const raw = await loadAdminRawData(db, now - 86_400_000);

      assert.equal(raw.users.length, 2);
      assert.equal(raw.perUser.alice?.repertoires, 1);
      assert.equal((raw.perUser.alice?.moves ?? 0) >= 1, true);
      assert.equal(raw.perUser.alice?.reviews, 1);
      assert.equal(raw.perUser.__legacy__, undefined);
      assert.equal(raw.activity.some((a) => a.userId === '__legacy__'), false);
      assert.deepEqual(raw.repertoireColors, { white: 1 });
      assert.equal(raw.reviewHours.length, 1);
      assert.equal(raw.reviewHours[0].rating, 3);
      assert.equal(raw.reviewHours[0].count, 1);
    });
  }
);

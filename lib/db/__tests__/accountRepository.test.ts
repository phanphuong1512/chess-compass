import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../sqliteAdapter';
import type { D1DatabaseLike } from '../d1';
import { deleteUserData, USER_TABLES } from '../accountRepository';

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', '..', 'migrations');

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
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  // Positions (study_nodes) are shared and not seeded here.
  raw.exec('PRAGMA foreign_keys = OFF;');
  return wrapNodeSqlite(raw);
}

async function count(db: D1DatabaseLike, table: string, col: string, id: string): Promise<number> {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${col} = ?`).bind(id).first<{ n: number }>();
  return Number(row?.n ?? 0);
}

async function seed(db: D1DatabaseLike, id: string) {
  const t = 1_700_000_000_000;
  await db.prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)').bind(id, `${id}@example.com`, id, '', t, t).run();
  await db.prepare('INSERT INTO study_repertoires (user_id, id, name, color, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, 'r1', 'Rep', 'white', '', t, t).run();
  await db.prepare('INSERT INTO study_edges (user_id, from_node_id, to_node_id, san, uci, repertoire_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, 'a', 'b', 'e4', 'e2e4', 'r1', t).run();
  await db.prepare('INSERT INTO study_cards (user_id, id, node_id, repertoire_id, due_date) VALUES (?, ?, ?, ?, ?)').bind(id, 'c1', 'b', 'r1', t).run();
  await db.prepare('INSERT INTO study_review_logs (user_id, card_id, rating, state, stability, difficulty, reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, 'c1', 3, 'review', 1, 5, t).run();
  await db.prepare("INSERT INTO feedback (user_id, category, message, page, created_at) VALUES (?, 'other', 'hello there', '/', ?)").bind(id, t).run();
}

test('deleteUserData removes every row of one user and nobody else', { skip: !DatabaseSync }, async () => {
  const db = freshDb();
  await seed(db, 'alice');
  await seed(db, 'bob');
  const bobBefore = await Promise.all(USER_TABLES.map((t) => count(db, t, 'user_id', 'bob')));
  await deleteUserData(db, 'alice');
  for (const table of USER_TABLES) assert.equal(await count(db, table, 'user_id', 'alice'), 0, table);
  assert.deepEqual(await Promise.all(USER_TABLES.map((t) => count(db, t, 'user_id', 'bob'))), bobBefore);
  assert.ok(bobBefore.filter((n) => n > 0).length >= 5, 'seed covers the study tables');
  assert.equal(await count(db, 'users', 'id', 'alice'), 0);
  assert.equal(await count(db, 'users', 'id', 'bob'), 1);
});

test('deleteUserData refuses an empty id', async () => {
  await assert.rejects(() => deleteUserData({} as D1DatabaseLike, ''));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../sqliteAdapter';
import { getUnseenNotice, markNoticeSeen } from '../noticeRepository';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let DatabaseSync: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch {
  // node:sqlite needs Node >= 22.13
}

test('a message goes to its own account only, until that account closes it', { skip: !DatabaseSync }, async () => {
  const raw = new DatabaseSync(':memory:');
  raw.exec(readFileSync(path.join(__dirname, '..', '..', '..', 'migrations', '0017_user_notices.sql'), 'utf8'));
  raw.exec("INSERT INTO user_notices (user_id, title, body, created_at) VALUES ('alice', 'Hi', 'Thanks', 1)");
  const db = wrapNodeSqlite(raw);

  assert.equal(await getUnseenNotice(db, 'bob'), null);
  const notice = await getUnseenNotice(db, 'alice');
  assert.equal(notice?.title, 'Hi');

  await markNoticeSeen(db, 'bob', notice!.id);
  assert.ok(await getUnseenNotice(db, 'alice'), 'another account cannot close it');
  await markNoticeSeen(db, 'alice', notice!.id);
  assert.equal(await getUnseenNotice(db, 'alice'), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../../db/sqliteAdapter';
import { PremiumRequiredError } from '../errors';
import { assertCanScan, recordScan, ScanRateLimitError, SCANS_PER_DAY } from '../scanRepository';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite');
const freshDb = () => {
  const raw = new DatabaseSync(':memory:');
  raw.exec(readFileSync(path.join(__dirname, '../../../migrations/0014_scoresheet_scans.sql'), 'utf8'));
  return wrapNodeSqlite(raw);
};
const NOW = Date.UTC(2027, 0, 20, 10);

test('the free plan reads 5 sheets a month, per user, and a new month starts again', async () => {
  const db = freshDb();
  for (let i = 0; i < 5; i++) {
    await assertCanScan(db, 'a', false, NOW);
    await recordScan(db, 'a', NOW);
  }
  await assert.rejects(assertCanScan(db, 'a', false, NOW), PremiumRequiredError);
  await assertCanScan(db, 'a', true, NOW);
  await assertCanScan(db, 'b', false, NOW);
  await assertCanScan(db, 'a', false, Date.UTC(2027, 1, 1, 1));
});

test('the daily guard holds for Premium too', async () => {
  const db = freshDb();
  for (let i = 0; i < SCANS_PER_DAY; i++) await recordScan(db, 'a', NOW);
  await assert.rejects(assertCanScan(db, 'a', true, NOW), ScanRateLimitError);
  await assertCanScan(db, 'a', true, NOW + 86_400_001);
});

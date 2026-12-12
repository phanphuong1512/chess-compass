import test from 'node:test';
import assert from 'node:assert/strict';
import { isDbOutageError, outageUntil } from '../outage';

test('recognises the D1 daily limit and resets at the next UTC midnight', () => {
  const err = new Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit: SQLITE_ERROR");
  assert.equal(isDbOutageError(err), true);
  const now = Date.UTC(2026, 11, 12, 15, 30);
  assert.equal(outageUntil(err, now), Date.UTC(2026, 11, 13));
});

test('other D1 failures retry soon; ordinary errors are not outages', () => {
  const err = new Error('D1_ERROR: Network connection lost.');
  assert.equal(isDbOutageError(err), true);
  assert.equal(outageUntil(err, 1000), 1000 + 300_000);
  assert.equal(isDbOutageError(new Error('UNIQUE constraint failed: users.email')), false);
});

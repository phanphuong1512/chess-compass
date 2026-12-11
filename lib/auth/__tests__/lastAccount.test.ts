import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLastAccount, safeLoginHint } from '../lastAccount';

test('a stored account is read back, bad data is dropped', () => {
  assert.deepEqual(parseLastAccount(JSON.stringify({ name: 'P', email: 'p@example.com', picture: 'https://x/y.png' })), {
    name: 'P',
    email: 'p@example.com',
    picture: 'https://x/y.png',
  });
  assert.equal(parseLastAccount('{"email":"nope"}'), null);
  assert.equal(parseLastAccount('not json'), null);
  assert.equal(parseLastAccount(JSON.stringify({ email: 'p@example.com', picture: 'javascript:alert(1)' }))?.picture, '');
});

test('login hints must be plain emails', () => {
  assert.equal(safeLoginHint('p@example.com'), 'p@example.com');
  assert.equal(safeLoginHint('p@example.com"><script>'), null);
  assert.equal(safeLoginHint(''), null);
});

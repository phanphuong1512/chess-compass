import test from 'node:test';
import assert from 'node:assert/strict';
import { createOAuthState, isValidOAuthState } from '../session';

test('state is 64 hex chars and unique', () => {
  const a = createOAuthState();
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.notEqual(a, createOAuthState());
});

test('state must match the cookie exactly', () => {
  const s = createOAuthState();
  assert.equal(isValidOAuthState(s, s), true);
  assert.equal(isValidOAuthState(s, createOAuthState()), false);
  assert.equal(isValidOAuthState(s, undefined), false);
  assert.equal(isValidOAuthState(null, s), false);
  assert.equal(isValidOAuthState('', ''), false);
});

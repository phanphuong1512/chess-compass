import test from 'node:test';
import assert from 'node:assert/strict';
import { safeReturnTo } from '../returnTo';

test('only same-site paths are accepted', () => {
  assert.equal(safeReturnTo('/pricing'), '/pricing');
  assert.equal(safeReturnTo('/settings#billing'), '/settings#billing');
  assert.equal(safeReturnTo('//evil.example'), null);
  assert.equal(safeReturnTo('https://evil.example'), null);
  assert.equal(safeReturnTo('/\\evil.example'), null);
  assert.equal(safeReturnTo('/api/auth/logout'), null);
  assert.equal(safeReturnTo(undefined), null);
});

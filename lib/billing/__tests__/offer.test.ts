import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFER_COOLDOWN_MS, mayShowOffer, parseStoredTime, shouldShowOffer } from '../offer';

const base = { limited: true, returning: true, lastShownAt: null, launchLeft: 10, checkoutOpen: true, now: 1_800_000_000_000 };

test('a returning free user sees the offer', () => {
  assert.ok(shouldShowOffer(base));
});

test('never on the first visit, for paying users, when checkout is closed or launch slots are gone', () => {
  assert.ok(!shouldShowOffer({ ...base, returning: false }));
  assert.ok(!shouldShowOffer({ ...base, limited: false }));
  assert.ok(!shouldShowOffer({ ...base, checkoutOpen: false }));
  assert.ok(!shouldShowOffer({ ...base, launchLeft: 0 }));
});

test('waits the cooldown after it was shown', () => {
  assert.ok(!shouldShowOffer({ ...base, lastShownAt: base.now - OFFER_COOLDOWN_MS + 1 }));
  assert.ok(shouldShowOffer({ ...base, lastShownAt: base.now - OFFER_COOLDOWN_MS }));
  assert.ok(!mayShowOffer({ ...base, lastShownAt: base.now - 1000 }));
});

test('stored times are parsed defensively', () => {
  assert.equal(parseStoredTime(null), null);
  assert.equal(parseStoredTime('abc'), null);
  assert.equal(parseStoredTime('-5'), null);
  assert.equal(parseStoredTime('1700000000000'), 1_700_000_000_000);
});

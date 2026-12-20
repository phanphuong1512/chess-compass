import test from 'node:test';
import assert from 'node:assert/strict';
import { FEATURES, OFFER_PERCENT, FREE_LIMITS, PLAN_IDS, PLANS, PREMIUM_LIMITS, freeMonths, isPlanId, launchDiscountPercent, perMonth, priceFor, savingPercent } from '../plans';
import { MAX_ACCOUNTS } from '../../chess/playerAccounts';

test('owner pricing: launch 9k / 24k / 39k / 69k / 179k (70% off 29k / 79k / 129k / 229k / 599k), list 49k / 129k / 199k / 349k / 899k', () => {
  assert.deepEqual(PLAN_IDS.map((id) => PLANS[id].amount), [9_000, 24_000, 39_000, 69_000, 179_000]);
  assert.deepEqual(PLAN_IDS.map((id) => PLANS[id].wasAmount), [29_000, 79_000, 129_000, 229_000, 599_000]);
  for (const id of PLAN_IDS) {
    const p = PLANS[id];
    // 30% of the old price, rounded to a whole 1k (lifetime 179.7k → 179k, a price ending in 9 like the rest)
    assert.ok(Math.abs(p.amount - (p.wasAmount * (100 - OFFER_PERCENT)) / 100) < 1000, id);
  }
  assert.equal(PLANS.premium_3m.durationDays, 90);
  assert.deepEqual(PLAN_IDS.map((id) => PLANS[id].listAmount), [49_000, 129_000, 199_000, 349_000, 899_000]);
  assert.equal(freeMonths(PLANS.premium_6m), 1);
  assert.equal(freeMonths(PLANS.premium_12m), 4);
  assert.equal(freeMonths(PLANS.premium_1m), 0);
  assert.equal(freeMonths(PLANS.premium_3m), 0);
});

test('the 3-month plan sits between 1 and 6 months per month', () => {
  const pm = (id: keyof typeof PLANS) => perMonth(PLANS[id])!;
  assert.ok(pm('premium_1m') > pm('premium_3m') && pm('premium_3m') > pm('premium_6m'));
  assert.equal(savingPercent(PLANS.premium_3m), 11);
  assert.ok(isPlanId('premium_3m'));
});

test('saving and per-month price are computed, not stated', () => {
  assert.equal(savingPercent(PLANS.premium_1m), 0);
  assert.equal(savingPercent(PLANS.premium_6m), 27);
  assert.equal(savingPercent(PLANS.premium_12m), 36);
  assert.equal(perMonth(PLANS.premium_12m), 5_800);
  assert.equal(savingPercent({ amount: 999_999, months: 6 }), 0);
});

test('plan ids are validated', () => {
  assert.ok(isPlanId('premium_6m'));
  assert.ok(!isPlanId('toString'));
  assert.ok(!isPlanId('premium_99m'));
});

test('limits agree with the app', () => {
  assert.equal(PREMIUM_LIMITS.linkedAccounts, MAX_ACCOUNTS);
  assert.ok(FREE_LIMITS.linkedAccounts < PREMIUM_LIMITS.linkedAccounts);
  assert.equal(new Set(FEATURES.map((f) => f.id)).size, FEATURES.length);
});

import { LIFETIME_EXPIRES_AT, extendPremium, isPremiumAt } from '../plans';
const DAY = 86_400_000;

test('extending adds to time left, never resets it', () => {
  const now = 1_800_000_000_000;
  assert.equal(extendPremium(now + 10 * DAY, PLANS.premium_1m, now), now + 40 * DAY);
  assert.equal(extendPremium(now - 5 * DAY, PLANS.premium_1m, now), now + 30 * DAY);
  assert.equal(extendPremium(null, PLANS.premium_12m, now), now + 365 * DAY);
});

test('lifetime is 179k, never expires, and stays lifetime', () => {
  const now = 1_800_000_000_000;
  assert.equal(PLANS.premium_lifetime.amount, 179_000);
  assert.equal(extendPremium(now + DAY, PLANS.premium_lifetime, now), LIFETIME_EXPIRES_AT);
  assert.equal(extendPremium(LIFETIME_EXPIRES_AT, PLANS.premium_1m, now), LIFETIME_EXPIRES_AT);
  assert.equal(savingPercent(PLANS.premium_lifetime), 0);
});

test('isPremiumAt compares with now', () => {
  assert.ok(isPremiumAt(2000, 1000));
  assert.ok(!isPremiumAt(1000, 1000));
  assert.ok(!isPremiumAt(null, 1000));
});

test('list prices sit above launch prices; the struck price is the charged one after launch', () => {
  for (const id of PLAN_IDS) {
    const p = PLANS[id];
    assert.ok(p.listAmount > p.amount, id);
    assert.equal(priceFor(p, 1), p.amount);
    assert.equal(priceFor(p, 0), p.listAmount);
  }
  assert.equal(launchDiscountPercent(PLANS.premium_1m), 81);
});

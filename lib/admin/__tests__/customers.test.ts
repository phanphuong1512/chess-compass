import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCustomerMetrics } from '../customers';
import { dayKey, DAY_MS } from '../metrics';
import { LIFETIME_EXPIRES_AT } from '@/lib/billing/plans';

const now = Date.UTC(2026, 11, 12, 5, 0, 0);
const d = (ago: number) => dayKey(now - ago * DAY_MS);

test('plans, online users, regulars and revenue', () => {
  const m = buildCustomerMetrics(
    {
      users: [
        { id: 'a', email: 'a@x', name: 'A', createdAt: now - 40 * DAY_MS, premiumExpiresAt: now + 10 * DAY_MS, lastSeenAt: now - 60_000 },
        { id: 'b', email: 'b@x', name: 'B', createdAt: now - 40 * DAY_MS, premiumExpiresAt: LIFETIME_EXPIRES_AT, lastSeenAt: now - 3600_000 },
        { id: 'c', email: 'c@x', name: 'C', createdAt: now - 5 * DAY_MS, premiumExpiresAt: null, lastSeenAt: null },
        { id: 'e', email: 'e@x', name: 'E', createdAt: now - 90 * DAY_MS, premiumExpiresAt: now - DAY_MS, lastSeenAt: null },
      ],
      visits: [0, 1, 3, 8].map((ago) => ({ userId: 'a', day: d(ago), lastAt: now - ago * DAY_MS, activeSeconds: 600 })).concat([
        { userId: 'b', day: d(20), lastAt: now - 20 * DAY_MS, activeSeconds: 120 },
      ]),
      orders: [
        { userId: 'a', orderCode: 'COA', plan: 'premium_1m', amount: 29_000, paidAt: now - 20 * DAY_MS },
        { userId: 'b', orderCode: 'COB', plan: 'premium_lifetime', amount: 599_000, paidAt: now - 45 * DAY_MS },
        { userId: 'gone', orderCode: 'COG', plan: 'premium_1m', amount: 0, paidAt: now - 70 * DAY_MS },
        { userId: 'e', orderCode: 'COE', plan: 'premium_1m', amount: 29_000, paidAt: now - 31 * DAY_MS },
      ],
    },
    { now }
  );
  assert.deepEqual(m.planCounts, { premium: 1, lifetime: 1, expired: 1, free: 1 });
  assert.equal(m.payingNow, 2);
  assert.equal(m.everPaid, 3);
  assert.equal(m.conversionPct, 75);
  assert.deepEqual(m.online.map((u) => u.id), ['a']);
  assert.equal(m.regularUsers, 1);
  assert.equal(m.customers.a.usage, 'regular');
  assert.equal(m.customers.b.usage, 'idle');
  assert.equal(m.customers.a.activeMinutes30, 40);
  assert.equal(m.customers.a.totalActiveMinutes, 40);
  assert.equal(m.customers.a.totalVisitDays, 4);
  assert.equal(m.visitorsToday, 1);
  assert.equal(m.revenueTotal, 657_000);
  assert.equal(m.revenue30d, 29_000);
  assert.equal(m.revenuePrev30d, 628_000);
  assert.equal(m.mrr, 29_000);
  assert.equal(m.avgMinutesPerVisitor30d, 21);
  assert.equal(m.revenueByPlan[0].plan, 'premium_lifetime');
  assert.deepEqual(m.purchases.map((p) => [p.orderCode, p.email]), [['COA', 'a@x'], ['COE', 'e@x'], ['COB', 'b@x'], ['COG', '']]);
});

test('all-time total minutes and days accumulate beyond the 30-day window', () => {
  const m = buildCustomerMetrics(
    {
      users: [
        { id: 'a', email: 'a@x', name: 'A', createdAt: now - 120 * DAY_MS, premiumExpiresAt: null, lastSeenAt: now - 60_000 },
        { id: 'b', email: 'b@x', name: 'B', createdAt: now - 120 * DAY_MS, premiumExpiresAt: null, lastSeenAt: null },
      ],
      visits: [
        { userId: 'a', day: d(2), lastAt: now - 2 * DAY_MS, activeSeconds: 600 },
        { userId: 'b', day: d(45), lastAt: now - 45 * DAY_MS, activeSeconds: 1800 },
      ],
      visitTotals: {
        a: { days: 12, seconds: 5_400 },
      },
      orders: [],
    },
    { now }
  );
  assert.equal(m.customers.a.activeMinutes30, 10);
  assert.equal(m.customers.a.totalActiveSeconds, 5_400);
  assert.equal(m.customers.a.totalActiveMinutes, 90);
  assert.equal(m.customers.a.totalVisitDays, 12);

  assert.equal(m.customers.b.activeMinutes30, 0);
  assert.equal(m.customers.b.totalActiveSeconds, 1800);
  assert.equal(m.customers.b.totalActiveMinutes, 30);
  assert.equal(m.customers.b.totalVisitDays, 1);
});

test('missing visit table means presence is not tracked yet', () => {
  const m = buildCustomerMetrics({ users: [], visits: null, orders: [] }, { now });
  assert.equal(m.presenceTracked, false);
  assert.equal(m.conversionPct, 0);
});

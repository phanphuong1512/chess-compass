import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdminDashboard,
  dayKey,
  DAY_MS,
  HOUR_MS,
  startOfLocalWeek,
  type AdminRawData,
} from '../metrics';

describe('admin metrics', () => {
  const NOW = Date.UTC(2026, 11, 9, 7, 0, 0); // 2026-12-09 14:00:00 UTC+7

  it('buckets dayKey and Monday-start weeks in UTC+7', () => {
    const t = Date.UTC(2026, 11, 8, 18, 0, 0); // 2026-12-09 01:00 UTC+7
    assert.equal(dayKey(t, 420), '2026-12-09');

    const weekStart = startOfLocalWeek(NOW, 420);
    assert.equal(dayKey(weekStart, 420), '2026-12-07');
  });

  it('aggregates KPIs, daily series, funnel, retention cohorts, and ignores non-user rows', () => {
    const raw: AdminRawData = {
      users: [
        {
          id: 'u1',
          email: 'u1@gmail.com',
          name: 'User One',
          createdAt: NOW - 2 * HOUR_MS, // today
          lastLogin: NOW - HOUR_MS,
        },
        {
          id: 'u2',
          email: 'u2@gmail.com',
          name: 'User Two',
          createdAt: NOW - 10 * DAY_MS, // prev 7d
          lastLogin: NOW - 3 * DAY_MS, // also active in last 7d & returned on 2+ days
        },
        {
          id: 'u3',
          email: 'u3@gmail.com',
          name: 'User Three',
          createdAt: NOW - 40 * DAY_MS, // > 30d ago
          lastLogin: NOW - 20 * DAY_MS, // active in 30d
        },
      ],
      activity: [
        { userId: 'u1', at: NOW - HOUR_MS },
        { userId: 'u2', at: NOW - 3 * DAY_MS },
        { userId: '__legacy__', at: NOW - HOUR_MS },
      ],
      reviewHours: [
        { hour: Math.floor((NOW - 2 * HOUR_MS) / HOUR_MS), rating: 3, count: 4 },
        { hour: Math.floor((NOW - 3 * DAY_MS) / HOUR_MS), rating: 1, count: 2 },
      ],
      perUser: {
        u1: { repertoires: 1, moves: 12, cards: 6, reviews: 4, deviations: 1 },
        u2: { repertoires: 1, moves: 5, cards: 5, reviews: 2, deviations: 0 },
        __legacy__: { repertoires: 3, moves: 100, cards: 50, reviews: 20, deviations: 5 },
      },
      repertoireColors: { white: 1, black: 1 },
      cardStates: { new: 5, learning: 3, review: 2, relearning: 1 },
      deviationPlatforms: { lichess: 1 },
    };

    const res = buildAdminDashboard(raw, { now: NOW, tzOffsetMinutes: 420, days: 30, cohortWeeks: 8 });

    assert.equal(res.kpis.totalUsers, 3);
    assert.equal(res.kpis.newUsers7d, 1);
    assert.equal(res.kpis.newUsersPrev7d, 1);
    assert.equal(res.kpis.dau, 1);
    assert.equal(res.kpis.wau, 2);
    assert.equal(res.kpis.mau, 3);
    assert.equal(res.kpis.totalRepertoires, 2);
    assert.equal(res.kpis.totalMoves, 17);
    assert.equal(res.kpis.reviews30d, 6);

    assert.equal(res.signupsDaily.length, 30);
    assert.equal(res.signupsDaily[29].value, 1);
    assert.equal(res.signupsDaily[29].highlight, true);

    const reviewsSum = res.reviewsDaily.reduce((s, d) => s + d.value, 0);
    assert.equal(reviewsSum, res.kpis.reviews30d);
    assert.deepEqual(res.ratingMix, { again: 2, hard: 0, good: 4, easy: 0 });

    assert.deepEqual(res.funnel, [
      { label: 'Signed up', count: 3, pct: 100 },
      { label: 'Created a repertoire', count: 2, pct: 67 },
      { label: 'Built 10+ moves', count: 1, pct: 33 },
      { label: 'Reviewed a card', count: 2, pct: 67 },
      { label: 'Came back on 2+ days', count: 2, pct: 67 },
    ]);

    // Only accounts opened 2 to 16 days ago.
    assert.equal(res.recentFunnel[0].count, raw.users.filter((u) => u.createdAt >= NOW - 16 * DAY_MS && u.createdAt < NOW - 2 * DAY_MS).length);
    assert.ok(res.recentFunnel[0].count > 0 && res.recentFunnel[0].count < 3);

    assert.equal(res.kpis.wauPrev, 1); // u2 signed up 10d ago
    assert.equal(res.kpis.lapseRatePct, 33);
    assert.equal(res.kpis.reviewsPerActiveUser30d, 2);
    assert.equal(res.kpis.avgMovesPerActivated, 9);
    assert.deepEqual(res.statusCounts, { new: 1, active: 1, 'at-risk': 1, dormant: 0 });
    assert.equal(res.userDirectory.length, 3);
    assert.equal(res.userDirectory[0].id, 'u1');
    assert.equal(res.userDirectory.find((u) => u.id === 'u3')?.activated, false);
    const heatTotal = res.reviewHeatmap.flat().reduce((a, b) => a + b, 0);
    assert.equal(heatTotal, res.kpis.reviews30d);
    assert.equal(res.reviewHeatmap[2][12], 4); // Wed 12:00 UTC+7

    const newestCohort = res.retention[res.retention.length - 1];
    assert.equal(newestCohort.size, 1);
    assert.equal(newestCohort.weeks[0], 100);
    assert.equal(newestCohort.weeks[1], null);
  });

  it('handles empty data cleanly', () => {
    const empty: AdminRawData = {
      users: [],
      activity: [],
      reviewHours: [],
      perUser: {},
      repertoireColors: {},
      cardStates: {},
      deviationPlatforms: {},
    };
    const res = buildAdminDashboard(empty, { now: NOW });
    assert.equal(res.kpis.totalUsers, 0);
    assert.equal(res.headline, 'No users have signed up yet.');
    assert.equal(res.signupsDaily.every((d) => d.value === 0), true);
  });
});

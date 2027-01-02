import test from 'node:test';
import assert from 'node:assert/strict';
import { battlePlan } from '../battlePlan';
import type { PlanItem } from '../index';

const item = (id: string, priority: number): PlanItem => ({ id, priority, tone: 'exploit', title: id, detail: '', evidence: '9 games' });
const d = {
  plan: [item('tilt', 99), item('opening-exploit-w', 80), item('opening-exploit-b', 75), item('opening-error-b-e4e5-Nf6', 88), item('structure-weak-iqp-with', 60), item('endgames-weak', 68), item('weak-phase', 66)],
  mistakes: { weakestPhase: 'endgame' } as never,
  targetLines: { w: [], b: [] },
};

test('the plan for White uses the opponent’s games as Black', () => {
  const white = battlePlan(d, 'w');
  assert.equal(white.headline?.id, 'opening-error-b-e4e5-Nf6');
  assert.deepEqual(white.groups.map((g) => g.items.map((i) => i.id)), [['opening-exploit-b'], ['structure-weak-iqp-with'], ['endgames-weak', 'weak-phase'], ['tilt']]);
  assert.equal(battlePlan(d, 'b').headline?.id, 'opening-exploit-w');
});

test('without opening evidence the strongest advice leads, and no evidence gives no headline', () => {
  assert.equal(battlePlan({ ...d, plan: [item('tilt', 60), item('endgames-weak', 68)] }, 'w').headline?.id, 'endgames-weak');
  assert.equal(battlePlan({ ...d, plan: [] }, 'w').headline, null);
});

test('their usual line is added for the chosen colour', () => {
  const c = { fromFen: '', toFen: '', uci: '' };
  const withLine = { ...d, plan: [], targetLines: { w: [], b: [{ opponentSide: 'b' as const, moves: [{ ...c, san: 'e4' }, { ...c, san: 'c5' }], games: 12, score: 42, note: '' }] } };
  assert.match(battlePlan(withLine, 'w').headline!.title, /e4 c5/);
  assert.equal(battlePlan(withLine, 'b').headline, null);
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeBuilderArrows } from '../builderArrows';
import type { CandidateMoveRecommendation } from '../chessbookBuilder';

function makeCandidate(
  san: string,
  uci: string,
  totalGames: number,
  playRatePct: number,
  whiteWinPct: number,
  blackWinPct: number
): CandidateMoveRecommendation {
  return {
    san,
    uci,
    playRatePct,
    totalGames,
    whiteWinPct,
    drawPct: 100 - whiteWinPct - blackWinPct,
    blackWinPct,
    expectedInNGames: 1,
    isSavedInRepertoire: false,
    isMainLineInRepertoire: false,
    compositeScore: 50,
  };
}

describe('builderArrows', () => {
  it('draws separate popular and highest win-rate arrows and filters tiny-sample noise', () => {
    const candidates: CandidateMoveRecommendation[] = [
      makeCandidate('e4', 'e2e4', 500, 50, 52, 30),
      makeCandidate('d4', 'd2d4', 450, 45, 61, 22),
      makeCandidate('Nh3', 'g1h3', 1, 0.1, 100, 0),
    ];

    const arrows = computeBuilderArrows({
      candidates,
      sideToMove: 'white',
      options: { showMostPopular: true, showBestWinRate: true },
    });

    assert.equal(arrows.length, 2);
    assert.deepEqual(
      arrows.map((a) => ({ from: a.from, to: a.to, badge: a.badge, tone: a.badgeTone })),
      [
        { from: 'e2', to: 'e4', badge: '52%', tone: 'popular' },
        { from: 'd2', to: 'd4', badge: '61%', tone: 'win' },
      ]
    );
  });

  it('merges into one starred arrow when most popular equals highest win-rate', () => {
    const candidates: CandidateMoveRecommendation[] = [
      makeCandidate('c5', 'c7c5', 600, 60, 28, 54),
      makeCandidate('e5', 'e7e5', 400, 40, 35, 45),
    ];

    const arrows = computeBuilderArrows({
      candidates,
      sideToMove: 'black',
      options: { showMostPopular: true, showBestWinRate: true },
    });

    assert.equal(arrows.length, 1);
    assert.equal(arrows[0].from, 'c7');
    assert.equal(arrows[0].to, 'c5');
    assert.equal(arrows[0].badge, '★ 54%');
    assert.equal(arrows[0].badgeTone, 'both');
  });

  it('returns empty when both toggles are disabled', () => {
    const candidates = [makeCandidate('e4', 'e2e4', 100, 100, 52, 30)];
    const arrows = computeBuilderArrows({
      candidates,
      sideToMove: 'white',
      options: { showMostPopular: false, showBestWinRate: false },
    });
    assert.deepEqual(arrows, []);
  });
});

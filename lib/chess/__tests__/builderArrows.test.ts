import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeBuilderArrows, computeRepertoireFocusArrows } from '../builderArrows';
import { lookupOpeningAfterMove } from '../openings';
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
      arrows.map((a) => ({ from: a.from, to: a.to, color: a.color, badge: a.badge, tone: a.badgeTone })),
      [
        { from: 'e2', to: 'e4', color: '#F59E0B', badge: '52%', tone: 'popular' },
        { from: 'd2', to: 'd4', color: '#A855F7', badge: '61%', tone: 'win' },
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

  it('names the position the first move reaches, not the repertoire, with its share', () => {
    const arrows = computeRepertoireFocusArrows({
      repertoireEdges: [{ uci: 'e2e4', san: 'e4', lines: 43 }],
      candidates: [makeCandidate('e4', 'e2e4', 1000, 48, 32, 23)],
      sideToMove: 'white',
      repertoireColor: 'white',
      openingNameForMove: (uci) =>
        lookupOpeningAfterMove('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', uci)?.name,
    });
    assert.equal(arrows[0].badge, "King's Pawn Game · 100%");
  });

  it('several own moves: each names its opening and its share of your lines, not global popularity', () => {
    const arrows = computeRepertoireFocusArrows({
      repertoireEdges: [
        { uci: 'c2c4', san: 'c4', lines: 77 },
        { uci: 'e2e4', san: 'e4', lines: 1 },
      ],
      candidates: [makeCandidate('e4', 'e2e4', 1000, 48, 32, 23), makeCandidate('c4', 'c2c4', 150, 8, 31, 23)],
      sideToMove: 'white',
      repertoireColor: 'white',
      openingNameForMove: (uci) => (uci === 'c2c4' ? 'English Opening' : "King's Pawn Game"),
    });
    assert.deepEqual(arrows.map((a) => a.badge), ['English Opening · 99%', "King's Pawn Game · 1%"]);
  });

  it('names a later move that opens a new opening (2.Nc3 → Vienna Game)', () => {
    const arrows = computeRepertoireFocusArrows({
      repertoireEdges: [{ uci: 'b1c3', san: 'Nc3', lines: 43 }],
      candidates: [],
      sideToMove: 'white',
      repertoireColor: 'white',
      openingNameForMove: () => 'Vienna Game',
      currentOpeningName: "King's Pawn Game",
    });
    assert.equal(arrows[0].badge, 'Vienna Game · 100%');
  });

  it('a move that opens nothing new shows the share alone', () => {
    const arrows = computeRepertoireFocusArrows({
      repertoireEdges: [{ uci: 'g1f3', san: 'Nf3', lines: 5 }],
      candidates: [makeCandidate('Nf3', 'g1f3', 300, 40, 34, 20)],
      sideToMove: 'white',
      repertoireColor: 'white',
      openingNameForMove: () => 'English Opening',
      currentOpeningName: 'English Opening',
    });
    assert.equal(arrows.length, 1);
    assert.equal(arrows[0].badge, '100%');
    assert.equal(arrows[0].badgeTone, 'repertoire');
  });

  it('shows top 3 opponent replies sorted by % play rate when opponent has multiple replies', () => {
    const candidates = [
      makeCandidate('e5', 'e7e5', 460, 46, 30, 28),
      makeCandidate('Nf6', 'g8f6', 250, 25, 31, 25),
      makeCandidate('c5', 'c7c5', 190, 19, 33, 27),
      makeCandidate('g6', 'g7g6', 50, 5, 35, 22),
    ];

    const arrows = computeRepertoireFocusArrows({
      repertoireEdges: [
        { uci: 'g7g6', san: 'g6' },
        { uci: 'e7e5', san: 'e5' },
        { uci: 'c7c5', san: 'c5' },
        { uci: 'g8f6', san: 'Nf6' },
      ],
      candidates,
      sideToMove: 'black',
      repertoireColor: 'white',
    });

    assert.equal(arrows.length, 3);
    assert.deepEqual(
      arrows.map((a) => ({ to: a.to, badge: a.badge, tone: a.badgeTone })),
      [
        { to: 'e5', badge: '46%', tone: 'popular' },
        { to: 'f6', badge: '25%', tone: 'popular' },
        { to: 'c5', badge: '19%', tone: 'popular' },
      ]
    );
  });

  it('shows up to 3 common opponent candidate replies at a repertoire leaf', () => {
    const candidates = [
      makeCandidate('d5', 'd7d5', 400, 42, 30, 29),
      makeCandidate('e6', 'e7e6', 300, 31, 31, 26),
      makeCandidate('c6', 'c7c6', 150, 16, 33, 25),
      makeCandidate('a6', 'a7a6', 50, 5, 40, 20),
    ];

    const arrows = computeRepertoireFocusArrows({
      repertoireEdges: [],
      candidates,
      sideToMove: 'black',
      repertoireColor: 'white',
    });

    assert.equal(arrows.length, 3);
    assert.deepEqual(
      arrows.map((a) => ({ to: a.to, badge: a.badge })),
      [
        { to: 'd5', badge: '42%' },
        { to: 'e6', badge: '31%' },
        { to: 'c6', badge: '16%' },
      ]
    );
  });
});

import { newOpeningLabel } from '../builderArrows';

describe('newOpeningLabel', () => {
  it('shows a family name from the start and only the new variation part inside a family', () => {
    assert.equal(newOpeningLabel('English Opening', null), 'English Opening');
    assert.equal(newOpeningLabel('Vienna Game', "King's Pawn Game"), 'Vienna Game');
    assert.equal(newOpeningLabel('Vienna Game: Max Lange Defense', 'Vienna Game'), 'Max Lange Defense');
    assert.equal(newOpeningLabel('Sicilian Defense: Najdorf Variation, English Attack', 'Sicilian Defense: Najdorf Variation'), 'English Attack');
  });
  it('is null when the move opens nothing new', () => {
    assert.equal(newOpeningLabel('Vienna Game', 'Vienna Game'), null);
    assert.equal(newOpeningLabel('Vienna Game', 'Vienna Game: Max Lange Defense'), null);
    assert.equal(newOpeningLabel(null, 'Vienna Game'), null);
  });
});

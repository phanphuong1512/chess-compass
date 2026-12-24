import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { ImportedGame } from '@/types/chess';
import {
  getOnboardingStorageKey,
  getStudyCacheOwnerKey,
  isLegacySeedRepertoire,
  shouldShowOnboarding,
  summarizeOpeningInsights,
} from '../onboardingInsights';

function makeGame(
  id: string,
  color: 'white' | 'black',
  result: '1-0' | '0-1' | '1/2-1/2',
  pgn: string
): ImportedGame {
  return {
    id,
    platform: 'lichess',
    white: color === 'white' ? 'hero' : 'opp',
    black: color === 'black' ? 'hero' : 'opp',
    whiteRating: 1600,
    blackRating: 1600,
    result,
    date: '2026-12-09',
    timeControl: 'blitz',
    pgn,
    url: `https://lichess.org/${id}`,
  };
}

describe('onboardingInsights', () => {
  it('shows onboarding only when initial load finished, not signed in, not dismissed, and user has 0 repertoires', () => {
    assert.equal(shouldShowOnboarding({ initialLoadDone: false, dismissed: false, repertoireCount: 0 }), false);
    assert.equal(shouldShowOnboarding({ initialLoadDone: true, dismissed: true, repertoireCount: 0 }), false);
    assert.equal(shouldShowOnboarding({ initialLoadDone: true, dismissed: false, repertoireCount: 1 }), false);
    assert.equal(shouldShowOnboarding({ initialLoadDone: true, dismissed: false, repertoireCount: 0, isAuthenticated: true }), false);
    assert.equal(shouldShowOnboarding({ initialLoadDone: true, dismissed: false, repertoireCount: 0, isAuthenticated: false }), true);
    // Signed in: only on the first sign-in (server says not onboarded), even with repertoires.
    assert.equal(shouldShowOnboarding({ initialLoadDone: true, dismissed: false, repertoireCount: 2, isAuthenticated: true, accountOnboarded: false }), true);
    assert.equal(shouldShowOnboarding({ initialLoadDone: true, dismissed: false, repertoireCount: 0, isAuthenticated: true, accountOnboarded: true }), false);
    assert.equal(shouldShowOnboarding({ initialLoadDone: true, dismissed: false, repertoireCount: 0, isAuthenticated: true, accountOnboarded: null }), false);
    assert.equal(shouldShowOnboarding({ initialLoadDone: true, dismissed: true, repertoireCount: 0, isAuthenticated: true, accountOnboarded: false }), false);
  });

  it('identifies legacy seed repertoire ids', () => {
    assert.equal(isLegacySeedRepertoire('rep_vienna'), true);
    assert.equal(isLegacySeedRepertoire('rep_white_e4'), true);
    assert.equal(isLegacySeedRepertoire('rep_black_sicilian'), true);
    assert.equal(isLegacySeedRepertoire('rep_custom_123'), false);
  });

  it('scopes onboarding dismissal and study cache ownership per account', () => {
    assert.equal(getOnboardingStorageKey(undefined), 'cc_onboarding_done:guest');
    assert.equal(getOnboardingStorageKey(null), 'cc_onboarding_done:guest');
    assert.equal(getOnboardingStorageKey('user_123'), 'cc_onboarding_done:user_123');

    assert.equal(getStudyCacheOwnerKey(undefined), 'guest');
    assert.equal(getStudyCacheOwnerKey(null), 'guest');
    assert.equal(getStudyCacheOwnerKey('user_123'), 'user:user_123');
  });

  it('groups games by ECO opening family and ranks weakest openings first', () => {
    const games: ImportedGame[] = [
      makeGame('g1', 'black', '1-0', '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6'),
      makeGame('g2', 'black', '1-0', '1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4'),
      makeGame('g3', 'white', '1-0', '1. e4 e5 2. Nc3 Nf6 3. f4 d5'),
      makeGame('g4', 'white', '1-0', '1. e4 e5 2. Nc3 Nc6 3. Bc4 Bc5'),
    ];

    const summary = summarizeOpeningInsights(games, ['hero']);
    assert.equal(summary.totalGames, 4);
    assert.equal(summary.wins, 2);
    assert.equal(summary.losses, 2);
    assert.equal(summary.scorePct, 50);
    assert.equal(summary.weakestOpenings.length, 1);
    assert.equal(summary.weakestOpenings[0].name, 'Sicilian Defense');
    assert.equal(summary.weakestOpenings[0].color, 'black');
    assert.equal(summary.weakestOpenings[0].scorePct, 0);
    assert.equal(summary.strongestOpenings[0].name, 'Vienna Game');
    assert.equal(summary.strongestOpenings[0].scorePct, 100);
  });

  it('ranks by points lost and leaves out openings with an even score', () => {
    const sicilian = '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6';
    const french = '1. e4 e6 2. d4 d5 3. Nc3 Nf6';
    const caro = '1. e4 c6 2. d4 d5 3. e5 Bf5';
    const games = [
      ...['1-0', '1-0', '1-0', '1-0', '0-1'].map((r, i) => makeGame(`s${i}`, 'black', r as '1-0', sicilian)),
      ...['1-0', '1-0'].map((r, i) => makeGame(`f${i}`, 'black', r as '1-0', french)),
      ...['1-0', '0-1'].map((r, i) => makeGame(`c${i}`, 'black', r as '1-0', caro)),
    ];
    const names = summarizeOpeningInsights(games, ['hero']).weakestOpenings.map((o) => o.name);
    assert.deepEqual(names, ['Sicilian Defense', 'French Defense']);
  });
});

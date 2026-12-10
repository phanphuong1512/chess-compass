import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDossier, type OpeningStat, type OpponentDossier, type Tally } from '../index';
import { OPENING_GAP, openingCalls, openingGapTone, readDossier } from '../insights';

const T = (games: number, wins: number, draws: number, losses: number): Tally => ({
  games,
  wins,
  draws,
  losses,
  score: games ? Math.round(((wins + draws / 2) / games) * 1000) / 10 : 0,
});

const opening = (name: string, side: 'w' | 'b', t: Tally): OpeningStat => ({ ...t, name, side, lowSample: t.games < 6, variations: [] });

/** An empty dossier with a realistic overall record, to override per test. */
function base(): OpponentDossier {
  const d = buildDossier([], { username: 'someone', platform: 'lichess' });
  return { ...d, overall: T(100, 50, 10, 40), sides: { w: T(50, 28, 4, 18), b: T(50, 22, 6, 22) } };
}

test('openingCalls flags openings at least 10 points off the colour average', () => {
  const d = base();
  d.openings.all.w = [opening('Italian Game', 'w', T(10, 2, 0, 8)), opening('Vienna Game', 'w', T(12, 10, 0, 2))];
  const { worst, best } = openingCalls(d);
  assert.equal(worst[0].stat.name, 'Italian Game');
  assert.equal(best[0].stat.name, 'Vienna Game');
  assert.ok(worst[0].delta < -10);
});

test('the report speaks about the scouted player in the third person', () => {
  const d = base();
  d.openings.all.b = [opening('Sicilian Defence', 'b', T(20, 5, 2, 13))];
  const r = readDossier(d);
  const h = r.sections.openings.find((i) => i.id === 'opening-worst-b');
  assert.ok(h && /they struggle/.test(h.text));
  assert.equal(h.tone, 'bad', 'tone is from the scouted player view');
  assert.equal(r.profile.find((x) => x.id === 'openings')?.verdict, 'leak');
  const all = Object.values(r.sections).flat().map((i) => i.text).join(' ');
  assert.doesNotMatch(all, /\byou(r)?\b/i, 'no second-person sentences about the scouted player');
});

test('tilt after a loss becomes a leak', () => {
  const d = base();
  d.psychology = { ...d.psychology, tilt: { postLoss: T(30, 9, 0, 21), postWin: T(30, 18, 0, 12), tiltScore: 60 } };
  const r = readDossier(d);
  assert.equal(r.profile.find((x) => x.id === 'nerves')?.verdict, 'leak');
  assert.ok(r.sections.psychology.some((i) => i.id === 'tilt' && i.tone === 'bad'));
  assert.match(r.headline, /handling losses/);
});

test('missing data is reported as unknown, never as a verdict', () => {
  const d = base();
  const r = readDossier(d);
  assert.equal(r.profile.find((x) => x.id === 'accuracy')?.verdict, 'unknown');
  assert.equal(r.profile.find((x) => x.id === 'clock')?.verdict, 'unknown');
  assert.equal(r.profile.find((x) => x.id === 'endgame')?.verdict, 'unknown');
  assert.equal(r.plan, d.plan, 'the report keeps the game plan');
});

test('time trouble that costs points is a clock leak', () => {
  const d = base();
  d.time = {
    games: 60,
    avgOpeningTimeShare: 12,
    timeTroubleRate: 35,
    timeTroubleScore: T(21, 6, 1, 14),
    noTimeTroubleScore: T(39, 24, 3, 12),
    avgTimeTroubleMove: 34,
    avgMoveSeconds: { opening: 3, middlegame: 9, endgame: 4 },
    errorsInTimeTroubleShare: null,
  };
  const r = readDossier(d);
  const clock = r.profile.find((x) => x.id === 'clock');
  assert.equal(clock?.verdict, 'leak');
  assert.equal(clock?.metric, '35% in time trouble');
  assert.ok(r.sections.time.some((i) => i.id === 'trouble-drop'));
});

test('the openings verdict and the openings list share one rule', () => {
  assert.equal(openingGapTone({ games: 4, score: 60, delta: -OPENING_GAP }, 3), 'leak');
  assert.equal(openingGapTone({ games: 4, score: 60, delta: -9.9 }, 3), null, 'a smaller gap is not a weak spot');
  assert.equal(openingGapTone({ games: 4, score: 30, delta: 2 }, 3), 'leak', 'losing clearly is a weak spot whatever their average');
  assert.equal(openingGapTone({ games: 2, score: 10, delta: -40 }, 3), null, 'too few games');
  assert.equal(openingGapTone({ games: 5, score: 80, delta: OPENING_GAP }, 3), 'strength');

  const d = base();
  d.openings.all.b = [opening("Queen's Pawn Game", 'b', T(4, 0, 1, 3))];
  const { worst } = openingCalls(d);
  assert.equal(worst.length, 1);
  assert.equal(worst[0].side, 'b', 'the weak opening is reported with its colour, so the list can open on it');
  assert.equal(openingGapTone({ ...worst[0].stat, delta: worst[0].delta }, d.minGames), 'leak');
});

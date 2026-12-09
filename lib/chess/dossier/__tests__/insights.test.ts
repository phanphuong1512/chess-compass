import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDossier, type OpeningStat, type OpponentDossier, type Tally } from '../index';
import { openingCalls, readDossier } from '../insights';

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

test('self perspective speaks to the player, hunter about them', () => {
  const d = base();
  d.openings.all.b = [opening('Sicilian Defence', 'b', T(20, 5, 2, 13))];
  const self = readDossier(d, 'self');
  const hunter = readDossier(d, 'hunter');
  const s = self.sections.openings.find((i) => i.id === 'opening-worst-b');
  const h = hunter.sections.openings.find((i) => i.id === 'opening-worst-b');
  assert.ok(s && /your weakest/.test(s.text));
  assert.ok(h && /they struggle/.test(h.text));
  assert.equal(s.tone, 'bad');
  assert.equal(h.tone, 'bad', 'tone stays from the scouted player view in both modes');
  assert.equal(self.profile.find((x) => x.id === 'openings')?.verdict, 'leak');
  assert.ok(self.plan.some((p) => p.id === 'fix-opening-b'));
});

test('tilt after a loss becomes a leak and an action in self mode', () => {
  const d = base();
  d.psychology = { ...d.psychology, tilt: { postLoss: T(30, 9, 0, 21), postWin: T(30, 18, 0, 12), tiltScore: 60 } };
  const r = readDossier(d, 'self');
  assert.equal(r.profile.find((x) => x.id === 'nerves')?.verdict, 'leak');
  assert.ok(r.sections.psychology.some((i) => i.id === 'tilt' && i.tone === 'bad'));
  assert.ok(r.plan.some((p) => p.id === 'fix-tilt'));
  assert.match(r.headline, /handling losses/);
});

test('missing data is reported as unknown, never as a verdict', () => {
  const d = base();
  const r = readDossier(d, 'hunter');
  assert.equal(r.profile.find((x) => x.id === 'accuracy')?.verdict, 'unknown');
  assert.equal(r.profile.find((x) => x.id === 'clock')?.verdict, 'unknown');
  assert.equal(r.profile.find((x) => x.id === 'endgame')?.verdict, 'unknown');
  assert.equal(r.plan, d.plan, 'hunter mode keeps the game plan');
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
  const r = readDossier(d, 'self');
  const clock = r.profile.find((x) => x.id === 'clock');
  assert.equal(clock?.verdict, 'leak');
  assert.equal(clock?.metric, '35% in time trouble');
  assert.ok(r.sections.time.some((i) => i.id === 'trouble-drop'));
});

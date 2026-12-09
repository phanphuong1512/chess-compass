/**
 * Reads a dossier and states what its numbers mean, in plain sentences.
 *
 * The same dossier can be read from two perspectives:
 * - `hunter`: you are preparing to play the scouted player ("they", "their").
 * - `self`: the scouted player is you, looking for your own leaks ("you", "your").
 *
 * Tones and verdicts are always from the scouted player's point of view:
 * `good` / `strength` means it goes well for them, `bad` / `leak` means it goes badly.
 * The UI paints good green and bad red in both perspectives; only the words change.
 */
import type { OpeningStat, OpponentDossier, PlanItem, Tally } from './index';
import { formatLine } from './index';
import { englishT, plural, tk, type Translator } from '@/lib/i18n';

export type Perspective = 'hunter' | 'self';
export type InsightTone = 'good' | 'bad' | 'neutral';
export type Verdict = 'strength' | 'average' | 'leak' | 'unknown';
export type InsightSection =
  | 'openings'
  | 'errors'
  | 'structures'
  | 'mistakes'
  | 'time'
  | 'psychology'
  | 'endgames'
  | 'traps';

export interface Insight {
  id: string;
  tone: InsightTone;
  /** The conclusion, one sentence. */
  text: string;
  /** The numbers behind it, short. */
  evidence?: string;
}

export type DimensionId = 'openings' | 'accuracy' | 'clock' | 'nerves' | 'endgame';

export interface ProfileDimension {
  id: DimensionId;
  label: string;
  verdict: Verdict;
  /** The key figure, e.g. "31% in time trouble". */
  metric: string | null;
  /** Why the verdict, one short sentence. */
  reason: string;
}

export interface DossierReading {
  perspective: Perspective;
  headline: string;
  profile: ProfileDimension[];
  sections: Record<InsightSection, Insight[]>;
  /** Ranked actions: how to beat them (hunter) or what to work on (self). */
  plan: PlanItem[];
}

type Side = 'w' | 'b';
const COLOUR: Record<Side, string> = { w: tk('White'), b: tk('Black') };

interface Words {
  sub: string;
  Sub: string;
  pos: string;
  Pos: string;
  obj: string;
}

export function wordsFor(p: Perspective): Words {
  return p === 'self'
    ? { sub: 'you', Sub: 'You', pos: 'your', Pos: 'Your', obj: 'you' }
    : { sub: 'they', Sub: 'They', pos: 'their', Pos: 'Their', obj: 'them' };
}

const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(Math.round(n))}`;
const record = (t: Translator, x: Tally) => t('{n} games, {w}W {d}D {l}L', { n: x.games, w: x.wins, d: x.draws, l: x.losses });
const PHASE = { opening: tk('opening'), middlegame: tk('middlegame'), endgame: tk('endgame') } as const;

function listJoin(t: Translator, items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')}${t(' and ')}${items[items.length - 1]}`;
}

interface OpeningCall {
  side: Side;
  stat: OpeningStat;
  delta: number;
}

/** Openings that differ clearly from the player's own average with that colour. */
export function openingCalls(d: OpponentDossier): { worst: OpeningCall[]; best: OpeningCall[] } {
  const worst: OpeningCall[] = [];
  const best: OpeningCall[] = [];
  for (const side of ['w', 'b'] as const) {
    const avg = d.sides[side].score;
    const list = d.openings.all[side].filter((o) => o.games >= d.minGames);
    const sorted = [...list].sort((a, b) => a.score - b.score);
    const lo = sorted[0];
    const hi = sorted[sorted.length - 1];
    if (lo && lo.score <= avg - 10) worst.push({ side, stat: lo, delta: lo.score - avg });
    if (hi && hi !== lo && hi.score >= avg + 10) best.push({ side, stat: hi, delta: hi.score - avg });
  }
  worst.sort((a, b) => a.delta - b.delta);
  best.sort((a, b) => b.delta - a.delta);
  return { worst, best };
}

function openingEvidence(t: Translator, p: Perspective, c: OpeningCall): string {
  const params = { score: c.stat.score, record: record(t, c.stat), delta: signed(c.delta), colour: t(COLOUR[c.side]) };
  return p === 'self'
    ? t('{score}% over {record}, {delta} points vs your {colour} average', params)
    : t('{score}% over {record}, {delta} points vs their {colour} average', params);
}

function readOpenings(d: OpponentDossier, p: Perspective, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
  const out: Insight[] = [];
  const { worst, best } = openingCalls(d);
  for (const c of worst) {
    const params = { colour: t(COLOUR[c.side]), opening: c.stat.name };
    out.push({
      id: `opening-worst-${c.side}`,
      tone: 'bad',
      text: p === 'self' ? t('As {colour}, the {opening} is your weakest opening.', params) : t('As {colour}, they struggle in the {opening}.', params),
      evidence: openingEvidence(t, p, c),
    });
  }
  for (const c of best) {
    const params = { colour: t(COLOUR[c.side]), opening: c.stat.name };
    out.push({
      id: `opening-best-${c.side}`,
      tone: 'good',
      text: p === 'self' ? t('As {colour}, the {opening} works best for you.', params) : t('As {colour}, the {opening} is their best weapon.', params),
      evidence: openingEvidence(t, p, c),
    });
  }
  const gap = d.sides.w.score - d.sides.b.score;
  if (d.sides.w.games >= 5 && d.sides.b.games >= 5 && Math.abs(gap) >= 8) {
    const strong: Side = gap > 0 ? 'w' : 'b';
    const weak: Side = strong === 'w' ? 'b' : 'w';
    const params = { strong: t(COLOUR[strong]), weak: t(COLOUR[weak]) };
    out.push({
      id: 'colour-gap',
      tone: 'neutral',
      text: p === 'self' ? t('You score clearly better with {strong} than with {weak}.', params) : t('They score clearly better with {strong} than with {weak}.', params),
      evidence: t('{strong} {a}% vs {weak} {b}%', { ...params, a: d.sides[strong].score, b: d.sides[weak].score }),
    });
  }
  const top = d.openings.asWhiteFirstMoves[0];
  if (top && top.share >= 80 && top.games >= 10) {
    out.push({
      id: 'first-move',
      tone: 'neutral',
      text:
        p === 'self'
          ? t('You open 1.{move} in almost every White game, so opponents can prepare for it.', { move: top.san })
          : t('They open 1.{move} in almost every White game: easy to prepare for.', { move: top.san }),
      evidence: t('{n}% of White games', { n: top.share }),
    });
  }
  if (out.length === 0) {
    out.push({
      id: 'openings-even',
      tone: 'neutral',
      text: p === 'self' ? t('No opening stands out: your results are decided later in the game.') : t('No opening stands out: their results are decided later in the game.'),
    });
  }

  const repeatErrors = d.openingErrors.length;
  let verdict: Verdict = 'average';
  if (worst.length > 0 || repeatErrors >= 2) verdict = 'leak';
  else if (best.length > 0) verdict = 'strength';
  const reason =
    worst.length > 0
      ? t('{opening} as {colour}: {score}%', { opening: worst[0].stat.name, colour: t(COLOUR[worst[0].side]), score: worst[0].stat.score })
      : repeatErrors >= 2
        ? t('{n} opening mistakes repeated', { n: repeatErrors })
        : best.length > 0
          ? t('{opening} as {colour}: {score}%', { opening: best[0].stat.name, colour: t(COLOUR[best[0].side]), score: best[0].stat.score })
          : t('No opening far from average');
  return {
    insights: out,
    dim: {
      id: 'openings',
      label: t('Openings'),
      verdict,
      metric: worst[0] ? t('{n} pts', { n: signed(worst[0].delta) }) : best[0] ? t('{n} pts', { n: signed(best[0].delta) }) : null,
      reason,
    },
  };
}

function readErrors(d: OpponentDossier, p: Perspective, t: Translator): Insight[] {
  return d.openingErrors.slice(0, 3).map((e) => {
    const move = `${e.moveNumber}${e.side === 'w' ? '.' : '...'}${e.san}`;
    const text = e.line.length
      ? p === 'self'
        ? t('You keep playing {move} after {line}.', { move, line: formatLine(e.line) })
        : t('They keep playing {move} after {line}.', { move, line: formatLine(e.line) })
      : p === 'self'
        ? t('You keep playing {move}.', { move })
        : t('They keep playing {move}.', { move });
    return {
      id: `err-${e.side}-${e.line.join('')}-${e.san}`,
      tone: 'bad' as const,
      text,
      evidence:
        e.kind === 'eval'
          ? t('{count} of {reached} times, −{loss}% win chance each time', { count: e.count, reached: e.reached, loss: e.avgLoss ?? 0 })
          : p === 'self'
            ? t('{count} games, your score {score}% after it', { count: e.count, score: e.score })
            : t('{count} games, their score {score}% after it', { count: e.count, score: e.score }),
    };
  });
}

function readStructures(d: OpponentDossier, p: Perspective, t: Translator): Insight[] {
  const out: Insight[] = [];
  const weak = d.structures.weakest[0];
  const strong = d.structures.strongest[0];
  if (weak)
    out.push({
      id: `structure-weak-${weak.id}`,
      tone: 'bad',
      text: p === 'self' ? t('You handle the {structure} structure badly.', { structure: t(weak.name) }) : t('They handle the {structure} structure badly.', { structure: t(weak.name) }),
      evidence: t('{score}% over {record}', { score: weak.score, record: record(t, weak) }),
    });
  if (strong)
    out.push({
      id: `structure-strong-${strong.id}`,
      tone: 'good',
      text: p === 'self' ? t('You are at home in the {structure} structure.', { structure: t(strong.name) }) : t('They are at home in the {structure} structure.', { structure: t(strong.name) }),
      evidence: t('{score}% over {record}', { score: strong.score, record: record(t, strong) }),
    });
  return out;
}

function readMistakes(d: OpponentDossier, p: Perspective, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
  const self = p === 'self';
  const m = d.mistakes;
  if (!m) {
    return {
      insights: [
        {
          id: 'no-evals',
          tone: 'neutral',
          text: t('No engine evaluations yet: run the engine scan to see where the mistakes happen.'),
        },
      ],
      dim: { id: 'accuracy', label: t('Accuracy'), verdict: 'unknown', metric: null, reason: t('Needs an engine scan') },
    };
  }
  const out: Insight[] = [];
  if (m.weakestPhase) {
    const wp = m.perPhase[m.weakestPhase];
    const others = (['opening', 'middlegame', 'endgame'] as const)
      .filter((ph) => ph !== m.weakestPhase && m.perPhase[ph].per10 !== null)
      .map((ph) => `${t(PHASE[ph])} ${m.perPhase[ph].per10}`);
    const phase = t(PHASE[m.weakestPhase]);
    out.push({
      id: 'weakest-phase',
      tone: 'bad',
      text: self ? t('Most of your errors come in the {phase}.', { phase }) : t('Most of their errors come in the {phase}.', { phase }),
      evidence: others.length
        ? t('{n} mistakes per 10 moves vs {others}', { n: wp.per10 ?? 0, others: others.join(', ') })
        : t('{n} mistakes per 10 moves', { n: wp.per10 ?? 0 }),
    });
  }
  const conv = m.conversion;
  const convEvidence = () => t('Converted {converted} of {chances} winning positions ({rate}%)', { converted: conv.converted, chances: conv.chances, rate: conv.rate ?? 0 });
  if (conv.rate !== null && conv.chances >= 5) {
    if (conv.rate < 60)
      out.push({
        id: 'conversion',
        tone: 'bad',
        text: self ? t('You let winning positions slip.') : t('They let winning positions slip.'),
        evidence: convEvidence(),
      });
    else if (conv.rate >= 80)
      out.push({
        id: 'conversion',
        tone: 'good',
        text: self ? t('Once ahead, you rarely let it go.') : t('Once ahead, they rarely let it go.'),
        evidence: convEvidence(),
      });
  }
  const cb = m.comeback;
  const cbEvidence = () => t('Saved {saved} of {chances} losing positions ({rate}%)', { saved: cb.saved, chances: cb.chances, rate: cb.rate ?? 0 });
  if (cb.rate !== null && cb.chances >= 5) {
    if (cb.rate >= 30)
      out.push({
        id: 'comeback',
        tone: 'good',
        text: self
          ? t('You fight back well from worse positions.')
          : t('They fight back from worse positions: a good position is not a won game.'),
        evidence: cbEvidence(),
      });
    else if (cb.rate <= 10)
      out.push({
        id: 'comeback',
        tone: 'bad',
        text: self ? t('Once worse, you rarely recover.') : t('Once worse, they rarely recover.'),
        evidence: cbEvidence(),
      });
  }
  if (m.firstMistakeMove !== null) {
    out.push({
      id: 'first-mistake',
      tone: 'neutral',
      text: t('The first real mistake usually comes around move {n}.', { n: m.firstMistakeMove }),
    });
  }

  let verdict: Verdict = 'average';
  if (conv.rate !== null && conv.chances >= 5 && conv.rate < 60) verdict = 'leak';
  else if (cb.rate !== null && cb.chances >= 5 && cb.rate <= 10) verdict = 'leak';
  else if (conv.rate !== null && conv.chances >= 5 && conv.rate >= 80) verdict = 'strength';
  const metric =
    conv.rate !== null && conv.chances >= 5
      ? t('{n}% converted', { n: conv.rate })
      : m.avgAccuracy !== null
        ? t('{n}% accuracy', { n: m.avgAccuracy })
        : null;
  const reason =
    verdict === 'leak'
      ? conv.rate !== null && conv.rate < 60
        ? t('Winning positions slip away')
        : t('Rarely recovers once worse')
      : verdict === 'strength'
        ? t('Converts winning positions')
        : m.weakestPhase
          ? t('Most errors in the {phase}', { phase: t(PHASE[m.weakestPhase]) })
          : t('No clear pattern');
  return { insights: out, dim: { id: 'accuracy', label: t('Accuracy'), verdict, metric, reason } };
}

function readTime(d: OpponentDossier, p: Perspective, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
  const self = p === 'self';
  const tm = d.time;
  if (!tm || tm.games < 5) {
    return {
      insights: [{ id: 'no-clock', tone: 'neutral', text: t('Not enough games with clock data to judge time use.') }],
      dim: { id: 'clock', label: t('Clock'), verdict: 'unknown', metric: null, reason: t('No clock data') },
    };
  }
  const out: Insight[] = [];
  const drop = tm.timeTroubleScore.games >= 5 ? tm.timeTroubleScore.score - tm.noTimeTroubleScore.score : null;
  if (tm.timeTroubleRate >= 25)
    out.push({
      id: 'trouble-often',
      tone: 'bad',
      text: self ? t('You get into time trouble too often.') : t('They often get into time trouble: keep the position complex.'),
      evidence: tm.avgTimeTroubleMove
        ? t('{n}% of games, from about move {move}', { n: tm.timeTroubleRate, move: tm.avgTimeTroubleMove })
        : t('{n}% of games', { n: tm.timeTroubleRate }),
    });
  else if (tm.timeTroubleRate <= 10)
    out.push({
      id: 'trouble-rare',
      tone: 'good',
      text: self ? t('You manage the clock well.') : t('They manage the clock well.'),
      evidence: t('Short of time in only {n}% of games', { n: tm.timeTroubleRate }),
    });
  if (drop !== null && drop <= -10)
    out.push({
      id: 'trouble-drop',
      tone: 'bad',
      text: self ? t('Time trouble costs you points.') : t('Time trouble costs them points.'),
      evidence: t('{a}% with under 10% of the clock vs {b}% otherwise', { a: tm.timeTroubleScore.score, b: tm.noTimeTroubleScore.score }),
    });
  else if (drop !== null && drop >= 0)
    out.push({
      id: 'trouble-calm',
      tone: 'good',
      text: self ? t('You hold up under time pressure.') : t('They hold up under time pressure.'),
      evidence: t('{a}% in time trouble vs {b}% otherwise', { a: tm.timeTroubleScore.score, b: tm.noTimeTroubleScore.score }),
    });
  if (tm.avgOpeningTimeShare !== null && tm.avgOpeningTimeShare >= 25)
    out.push({
      id: 'slow-opening',
      tone: 'bad',
      text: self ? t('You spend a lot of the clock in the opening.') : t('They spend a lot of the clock in the opening.'),
      evidence: t('{n}% of the clock goes on the first 10 moves', { n: tm.avgOpeningTimeShare }),
    });
  if (out.length === 0)
    out.push({
      id: 'clock-normal',
      tone: 'neutral',
      text: self ? t('Your time use is ordinary.') : t('Their time use is ordinary.'),
      evidence: t('{n}% of games in time trouble', { n: tm.timeTroubleRate }),
    });

  let verdict: Verdict = 'average';
  if (tm.timeTroubleRate >= 25 || (drop !== null && drop <= -10)) verdict = 'leak';
  else if (tm.timeTroubleRate <= 10) verdict = 'strength';
  return {
    insights: out,
    dim: {
      id: 'clock',
      label: t('Clock'),
      verdict,
      metric: t('{n}% in time trouble', { n: tm.timeTroubleRate }),
      reason:
        verdict === 'leak'
          ? drop !== null && drop <= -10
            ? t('Score drops to {n}% in time trouble', { n: tm.timeTroubleScore.score })
            : t('Often short of time')
          : verdict === 'strength'
            ? t('Rarely short of time')
            : t('Ordinary time use'),
    },
  };
}

function readPsychology(d: OpponentDossier, p: Perspective, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
  const self = p === 'self';
  const ps = d.psychology;
  const out: Insight[] = [];
  const O = d.overall.score;
  const post = ps.tilt.postLoss;
  const tiltDiff = post.games >= 8 ? post.score - O : null;
  if (tiltDiff !== null && tiltDiff <= -8)
    out.push({
      id: 'tilt',
      tone: 'bad',
      text: self
        ? t('A loss carries over into your next game.')
        : t('A loss carries over into their next game: the game after you beat them is your best chance.'),
      evidence: t('{a}% in the game after a loss vs {b}% overall ({n} games)', { a: post.score, b: O, n: post.games }),
    });
  else if (tiltDiff !== null && tiltDiff >= -2)
    out.push({
      id: 'no-tilt',
      tone: 'good',
      text: self ? t('You shake off losses.') : t('They shake off losses.'),
      evidence: t('{a}% in the game after a loss vs {b}% overall', { a: post.score, b: O }),
    });
  const { early, late } = ps.session;
  const fade = early.games >= 5 && late.games >= 5 ? late.score - early.score : null;
  if (fade !== null && fade <= -12)
    out.push({
      id: 'fade',
      tone: 'bad',
      text: self ? t('You fade in long sessions.') : t('They fade in long sessions.'),
      evidence: t('Games 1-3 of a session: {a}%, game 4 and later: {b}%', { a: early.score, b: late.score }),
    });
  if (ps.maxLossStreak >= 6)
    out.push({
      id: 'streak',
      tone: 'bad',
      text: self ? t('You keep playing through losing streaks.') : t('They keep playing through losing streaks.'),
      evidence: t('Longest run of losses: {n}', { n: ps.maxLossStreak }),
    });
  if (ps.flagRate !== null && ps.flagRate > 15)
    out.push({
      id: 'flag',
      tone: 'bad',
      text: self ? t('Many of your losses are on time.') : t('Many of their losses are on time.'),
      evidence: ps.lostOnTimeNotWorse
        ? t('{n}% of losses, {k} of them in positions that were not worse', { n: ps.flagRate, k: ps.lostOnTimeNotWorse })
        : t('{n}% of losses', { n: ps.flagRate }),
    });
  if (ps.avgResignMove !== null && ps.avgResignMove <= 30 && (ps.resignationRate ?? 0) > 30)
    out.push({
      id: 'resign-early',
      tone: 'bad',
      text: self ? t('You resign early.') : t('They resign early.'),
      evidence: t('{n}% of losses by resignation, at move {move} on average', { n: ps.resignationRate ?? 0, move: ps.avgResignMove }),
    });
  const [vsHigher, , vsLower] = ps.byRatingGap;
  if (vsHigher && vsHigher.games >= 5 && vsHigher.score >= 50)
    out.push({
      id: 'giant-killer',
      tone: 'good',
      text: self ? t('You play up to stronger opponents.') : t('They play up to stronger opponents.'),
      evidence: t('{n}% against players 100+ points higher ({games} games)', { n: vsHigher.score, games: vsHigher.games }),
    });
  if (vsLower && vsLower.games >= 5 && vsLower.score < 60)
    out.push({
      id: 'upsets',
      tone: 'bad',
      text: self ? t('You drop points to weaker opponents.') : t('They drop points to weaker opponents.'),
      evidence: t('{n}% against players 100+ points lower ({games} games)', { n: vsLower.score, games: vsLower.games }),
    });
  if (out.length === 0)
    out.push({
      id: 'steady',
      tone: 'neutral',
      text: self
        ? t('Nothing unusual in how you handle wins, losses and long sessions.')
        : t('Nothing unusual in how they handle wins, losses and long sessions.'),
    });

  let verdict: Verdict = 'unknown';
  if (tiltDiff !== null || fade !== null) {
    if ((tiltDiff !== null && tiltDiff <= -8) || (fade !== null && fade <= -12)) verdict = 'leak';
    else if (tiltDiff !== null && tiltDiff >= -2 && (fade === null || fade > -5)) verdict = 'strength';
    else verdict = 'average';
  }
  return {
    insights: out,
    dim: {
      id: 'nerves',
      label: t('Nerves'),
      verdict,
      metric: post.games >= 8 ? t('{n}% after a loss', { n: post.score }) : null,
      reason:
        verdict === 'unknown'
          ? t('Too few games in a row')
          : verdict === 'leak'
            ? tiltDiff !== null && tiltDiff <= -8
              ? t('Tilts after a loss')
              : t('Fades in long sessions')
            : verdict === 'strength'
              ? t('Shakes off losses')
              : t('Small dip after a loss'),
    },
  };
}

function readEndgames(d: OpponentDossier, p: Perspective, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
  const self = p === 'self';
  const e = d.endgames;
  const O = d.overall.score;
  const out: Insight[] = [];
  if (e.reached.games < 5) {
    return {
      insights: [{ id: 'few-endgames', tone: 'neutral', text: t('Too few games reached an endgame to judge.') }],
      dim: { id: 'endgame', label: t('Endgames'), verdict: 'unknown', metric: null, reason: t('Few endgames') },
    };
  }
  const diff = e.reached.score - O;
  const reachedEvidence = t('{a}% in games that reach an endgame vs {b}% overall', { a: e.reached.score, b: O });
  if (diff >= 5)
    out.push({
      id: 'endgame-strong',
      tone: 'good',
      text: self ? t('You get stronger as pieces come off.') : t('They get stronger as pieces come off.'),
      evidence: reachedEvidence,
    });
  else if (diff <= -8)
    out.push({
      id: 'endgame-weak',
      tone: 'bad',
      text: self ? t('You lose ground in the endgame.') : t('They lose ground in the endgame.'),
      evidence: reachedEvidence,
    });
  const types = e.byType.filter((x) => x.games >= d.minGames).sort((a, b) => a.score - b.score);
  const worst = types[0];
  if (worst && worst.score <= 40)
    out.push({
      id: `type-${worst.type}`,
      tone: 'bad',
      text: t('{type} are a weak spot.', { type: t(worst.label) }),
      evidence: t('{score}% over {record}', { score: worst.score, record: record(t, worst) }),
    });
  const best = types[types.length - 1];
  if (best && best !== worst && best.score >= 65)
    out.push({
      id: `type-${best.type}`,
      tone: 'good',
      text: self ? t('{type} go well for you.', { type: t(best.label) }) : t('{type} go well for them.', { type: t(best.label) }),
      evidence: t('{score}% over {record}', { score: best.score, record: record(t, best) }),
    });
  if (e.down.games >= 5 && e.down.score >= 35)
    out.push({
      id: 'holds-worse',
      tone: 'good',
      text: self ? t('You hold worse endgames well.') : t('They hold worse endgames well.'),
      evidence: t('{n}% when down material ({games} games)', { n: e.down.score, games: e.down.games }),
    });
  if (e.up.games >= 5 && e.up.score < 70)
    out.push({
      id: 'fails-better',
      tone: 'bad',
      text: self ? t('You fail to win better endgames.') : t('They fail to win better endgames.'),
      evidence: t('{n}% when up material ({games} games)', { n: e.up.score, games: e.up.games }),
    });
  if (out.length === 0)
    out.push({
      id: 'endgame-even',
      tone: 'neutral',
      text: self ? t('Your endgame results match your overall score.') : t('Their endgame results match their overall score.'),
      evidence: t('{a}% vs {b}%', { a: e.reached.score, b: O }),
    });

  const verdict: Verdict = diff >= 5 ? 'strength' : diff <= -8 ? 'leak' : 'average';
  return {
    insights: out,
    dim: {
      id: 'endgame',
      label: t('Endgames'),
      verdict,
      metric: t('{n}% in endgames', { n: e.reached.score }),
      reason: verdict === 'average' ? t('Close to overall score') : t('{n} pts vs overall', { n: signed(diff) }),
    },
  };
}

function readTraps(d: OpponentDossier, p: Perspective, t: Translator): Insight[] {
  const self = p === 'self';
  const out: Insight[] = [];
  for (const x of d.traps.fallen.slice(0, 2))
    out.push({
      id: `trap-${x.id}`,
      tone: 'bad',
      text: self ? t('You fell for the {trap}.', { trap: t(x.name) }) : t('They fell for the {trap}.', { trap: t(x.name) }),
      evidence: plural(t, x.count, '{n} time', '{n} times'),
    });
  if (d.traps.earlyLosses.length >= 3)
    out.push({
      id: 'early-losses',
      tone: 'bad',
      text: self ? t('You sometimes collapse before move 20.') : t('They sometimes collapse before move 20.'),
      evidence: t('{n} losses within 20 moves', { n: d.traps.earlyLosses.length }),
    });
  if (d.traps.set.length)
    out.push({
      id: 'traps-set',
      tone: 'good',
      text: self ? t('You catch opponents in known traps.') : t('They catch opponents in known traps.'),
      evidence: d.traps.set.map((x) => `${t(x.name)} ×${x.count}`).join(', '),
    });
  return out;
}

function selfPlan(d: OpponentDossier, dims: ProfileDimension[], sections: Record<InsightSection, Insight[]>, t: Translator): PlanItem[] {
  const plan: PlanItem[] = [];
  const { worst, best } = openingCalls(d);
  for (const c of worst) {
    plan.push({
      id: `fix-opening-${c.side}`,
      priority: 90 - c.stat.score / 4,
      tone: 'exploit',
      title: t('Work on the {opening} as {colour}', { opening: c.stat.name, colour: t(COLOUR[c.side]) }),
      detail: t('Replay those games to see where it goes wrong, then build or drill your line for it in My Repertoire.'),
      evidence: openingEvidence(t, 'self', c),
    });
  }
  for (const e of d.openingErrors.slice(0, 2)) {
    const move = `${e.moveNumber}${e.side === 'w' ? '.' : '...'}${e.san}`;
    plan.push({
      id: `fix-error-${e.side}-${e.line.join('')}-${e.san}`,
      priority: 86,
      tone: 'exploit',
      title: e.line.length ? t('Stop playing {move} after {line}', { move, line: formatLine(e.line) }) : t('Stop playing {move}', { move }),
      detail: t('Add the better move to your repertoire so it gets drilled.'),
      evidence:
        e.kind === 'eval'
          ? t('{count} of {reached} times, −{loss}% win chance each time', { count: e.count, reached: e.reached, loss: e.avgLoss ?? 0 })
          : t('{count} games, {score}% after it', { count: e.count, score: e.score }),
    });
  }
  const dim = (id: DimensionId) => dims.find((x) => x.id === id);
  const tm = d.time;
  if (dim('clock')?.verdict === 'leak' && tm) {
    plan.push({
      id: 'fix-clock',
      priority: 80,
      tone: 'exploit',
      title: t('Use less time early so you are not rushed later'),
      detail: t('Play known opening moves quickly and set yourself a time check at move 20.'),
      evidence: t('Time trouble in {n}% of games; {a}% in them vs {b}% otherwise', { n: tm.timeTroubleRate, a: tm.timeTroubleScore.score, b: tm.noTimeTroubleScore.score }),
    });
  }
  const ps = d.psychology;
  if (sections.psychology.some((i) => i.id === 'tilt')) {
    plan.push({
      id: 'fix-tilt',
      priority: 78,
      tone: 'exploit',
      title: t('Take a break after a loss'),
      detail: t('The next game after a loss goes clearly worse. Stop after two losses in a row.'),
      evidence: t('{a}% after a loss vs {b}% overall', { a: ps.tilt.postLoss.score, b: d.overall.score }),
    });
  }
  if (sections.psychology.some((i) => i.id === 'fade')) {
    plan.push({
      id: 'fix-fade',
      priority: 66,
      tone: 'exploit',
      title: t('Keep sessions short'),
      detail: t('Your results drop from the fourth game of a session.'),
      evidence: t('{a}% in games 1-3 vs {b}% later', { a: ps.session.early.score, b: ps.session.late.score }),
    });
  }
  const m = d.mistakes;
  if (m && m.conversion.rate !== null && m.conversion.chances >= 5 && m.conversion.rate < 60) {
    plan.push({
      id: 'fix-conversion',
      priority: 76,
      tone: 'exploit',
      title: t('Practise converting winning positions'),
      detail: t('When ahead, trade pieces, remove counterplay and stop looking for a knockout.'),
      evidence: t('{converted} of {chances} winning positions converted', { converted: m.conversion.converted, chances: m.conversion.chances }),
    });
  }
  if (m?.weakestPhase) {
    const wp = m.perPhase[m.weakestPhase];
    const phase = t(PHASE[m.weakestPhase]);
    plan.push({
      id: 'fix-phase',
      priority: 60,
      tone: 'exploit',
      title: t('Train the {phase}', { phase }),
      detail:
        m.weakestPhase === 'opening'
          ? t('Drill your repertoire lines until the first 12 moves are automatic.')
          : m.weakestPhase === 'middlegame'
            ? t('Mistake review and Puzzles target exactly these positions.')
            : t('Study basic rook and pawn endings; most points leak there.'),
      evidence: t('{n} mistakes per 10 moves in the {phase}', { n: wp.per10 ?? 0, phase }),
    });
  }
  if (dim('endgame')?.verdict === 'leak') {
    plan.push({
      id: 'fix-endgame',
      priority: 64,
      tone: 'exploit',
      title: t('Study endgames'),
      detail: sections.endgames.find((i) => i.id.startsWith('type-') && i.tone === 'bad')?.text ?? t('You score below your average once the queens come off.'),
      evidence: t('{a}% in endgames vs {b}% overall', { a: d.endgames.reached.score, b: d.overall.score }),
    });
  }
  for (const tr of d.traps.fallen.slice(0, 1)) {
    plan.push({
      id: `fix-trap-${tr.id}`,
      priority: 70,
      tone: 'exploit',
      title: t('Learn the {trap}', { trap: t(tr.name) }),
      detail: t('You have fallen for it in your own games; add the refutation to your repertoire.'),
      evidence: plural(t, tr.count, '{n} time', '{n} times'),
    });
  }
  for (const c of best.slice(0, 1)) {
    plan.push({
      id: `keep-opening-${c.side}`,
      priority: 40,
      tone: 'avoid',
      title: t('Keep steering into the {opening} as {colour}', { opening: c.stat.name, colour: t(COLOUR[c.side]) }),
      detail: t('It is where you score best with this colour.'),
      evidence: t('{score}% over {record}', { score: c.stat.score, record: record(t, c.stat) }),
    });
  }
  return plan.sort((a, b) => b.priority - a.priority);
}

const DIM_NAME: Record<DimensionId, string> = {
  openings: tk('the opening'),
  accuracy: tk('converting and defending'),
  clock: tk('the clock'),
  nerves: tk('handling losses'),
  endgame: tk('the endgame'),
};

function headline(p: Perspective, dims: ProfileDimension[], d: OpponentDossier, t: Translator): string {
  const leaks = listJoin(t, dims.filter((x) => x.verdict === 'leak').map((x) => t(DIM_NAME[x.id])));
  const strengths = listJoin(t, dims.filter((x) => x.verdict === 'strength').map((x) => t(DIM_NAME[x.id])));
  if (d.overall.games < 10) return t('Only {n} games: treat every conclusion as a hint.', { n: d.overall.games });
  if (p === 'self') {
    if (leaks && strengths) return t('You lose most points in {leaks}; you are strong in {strengths}.', { leaks, strengths });
    if (leaks) return t('You lose most points in {leaks}.', { leaks });
    if (strengths) return t('No clear leak. Your strength is {strengths}.', { strengths });
    return t('No clear leak in these games. Progress will come from better calculation in the middlegame.');
  }
  if (leaks && strengths) return t('Their weak spots are {leaks}; they are strong in {strengths}.', { leaks, strengths });
  if (leaks) return t('Their weak spots are {leaks}.', { leaks });
  if (strengths) return t('No clear weak spot, and they are strong in {strengths}. Aim for a middlegame you know well.', { strengths });
  return t('No clear weak spot. Aim for a middlegame you know well and outplay them move by move.');
}

export function readDossier(d: OpponentDossier, perspective: Perspective, t: Translator = englishT): DossierReading {
  const openings = readOpenings(d, perspective, t);
  const mistakes = readMistakes(d, perspective, t);
  const time = readTime(d, perspective, t);
  const psychology = readPsychology(d, perspective, t);
  const endgames = readEndgames(d, perspective, t);
  const sections: Record<InsightSection, Insight[]> = {
    openings: openings.insights,
    errors: readErrors(d, perspective, t),
    structures: readStructures(d, perspective, t),
    mistakes: mistakes.insights,
    time: time.insights,
    psychology: psychology.insights,
    endgames: endgames.insights,
    traps: readTraps(d, perspective, t),
  };
  const profile = [openings.dim, mistakes.dim, time.dim, psychology.dim, endgames.dim];
  return {
    perspective,
    headline: headline(perspective, profile, d, t),
    profile,
    sections,
    plan: perspective === 'self' ? selfPlan(d, profile, sections, t) : d.plan,
  };
}

/**
 * Reads a dossier and states what its numbers mean, in plain sentences, about the
 * scouted player ("they", "their"). The same report serves for an opponent and for
 * your own account.
 *
 * Tones and verdicts are from the scouted player's point of view:
 * `good` / `strength` means it goes well for them, `bad` / `leak` means it goes badly.
 */
import type { OpeningStat, OpponentDossier, PlanItem, Tally } from './index';
import { formatLine } from './index';
import {
  ENDGAME_TYPE_STRONG,
  ENDGAME_TYPE_WEAK,
  LONG_LOSS_STREAK,
  TIME_TROUBLE_OFTEN,
  TIME_TROUBLE_RARE,
  MIN_CHANCES as MIN_CHANCES_METRIC,
  collapsesWhenWorse,
  convertsPoorly,
  convertsWell,
  defendsStubbornly,
  endgameGap,
  endgameStrong,
  endgameWeak,
  fades,
  losesOnTime,
  openingGapTone,
  resignsEarly,
  sessionFade,
  shakesOffLosses,
  tiltGap,
  tilts,
} from './rules';

export { OPENING_GAP, OPENING_LOSING, openingGapTone } from './rules';
import { englishT, plural, tk, type Translator } from '@/lib/i18n';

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
  headline: string;
  profile: ProfileDimension[];
  sections: Record<InsightSection, Insight[]>;
  /** Ranked actions: how to play against them. */
  plan: PlanItem[];
}

type Side = 'w' | 'b';
const COLOUR: Record<Side, string> = { w: tk('White'), b: tk('Black') };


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
    const rows = d.openings.all[side].map((stat) => ({ side, stat, delta: Math.round((stat.score - avg) * 10) / 10 }));
    const leaks = rows.filter((r) => openingGapTone({ ...r.stat, delta: r.delta }, d.minGames) === 'leak');
    const strengths = rows.filter((r) => openingGapTone({ ...r.stat, delta: r.delta }, d.minGames) === 'strength');
    const lo = leaks.sort((a, b) => a.delta - b.delta)[0];
    const hi = strengths.sort((a, b) => b.delta - a.delta)[0];
    if (lo) worst.push(lo);
    if (hi) best.push(hi);
  }
  worst.sort((a, b) => a.delta - b.delta);
  best.sort((a, b) => b.delta - a.delta);
  return { worst, best };
}

function openingEvidence(t: Translator, c: OpeningCall): string {
  const params = { score: c.stat.score, record: record(t, c.stat), delta: signed(c.delta), colour: t(COLOUR[c.side]) };
  return t('{score}% over {record}, {delta} points vs their {colour} average', params);
}

function readOpenings(d: OpponentDossier, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
  const out: Insight[] = [];
  const { worst, best } = openingCalls(d);
  for (const c of worst) {
    const params = { colour: t(COLOUR[c.side]), opening: c.stat.name };
    out.push({
      id: `opening-worst-${c.side}`,
      tone: 'bad',
      text: t('As {colour}, they struggle in the {opening}.', params),
      evidence: openingEvidence(t, c),
    });
  }
  for (const c of best) {
    const params = { colour: t(COLOUR[c.side]), opening: c.stat.name };
    out.push({
      id: `opening-best-${c.side}`,
      tone: 'good',
      text: t('As {colour}, the {opening} is their best weapon.', params),
      evidence: openingEvidence(t, c),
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
      text: t('They score clearly better with {strong} than with {weak}.', params),
      evidence: t('{strong} {a}% vs {weak} {b}%', { ...params, a: d.sides[strong].score, b: d.sides[weak].score }),
    });
  }
  const top = d.openings.asWhiteFirstMoves[0];
  if (top && top.share >= 80 && top.games >= 10) {
    out.push({
      id: 'first-move',
      tone: 'neutral',
      text:
        t('They open 1.{move} in almost every White game: easy to prepare for.', { move: top.san }),
      evidence: t('{n}% of White games', { n: top.share }),
    });
  }
  if (out.length === 0) {
    out.push({
      id: 'openings-even',
      tone: 'neutral',
      text: t('No opening stands out: their results are decided later in the game.'),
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

function readErrors(d: OpponentDossier, t: Translator): Insight[] {
  return d.openingErrors.slice(0, 3).map((e) => {
    const move = `${e.moveNumber}${e.side === 'w' ? '.' : '...'}${e.san}`;
    const text = e.line.length
      ? t('They keep playing {move} after {line}.', { move, line: formatLine(e.line) })
      : t('They keep playing {move}.', { move });
    return {
      id: `err-${e.side}-${e.line.join('')}-${e.san}`,
      tone: 'bad' as const,
      text,
      evidence:
        e.kind === 'eval'
          ? t('{count} of {reached} times, −{loss}% win chance each time', { count: e.count, reached: e.reached, loss: e.avgLoss ?? 0 })
          : t('{count} games, their score {score}% after it', { count: e.count, score: e.score }),
    };
  });
}

function readStructures(d: OpponentDossier, t: Translator): Insight[] {
  const out: Insight[] = [];
  const weak = d.structures.weakest[0];
  const strong = d.structures.strongest[0];
  if (weak)
    out.push({
      id: `structure-weak-${weak.id}`,
      tone: 'bad',
      text: t('They handle the {structure} structure badly.', { structure: t(weak.name) }),
      evidence: t('{score}% over {record}', { score: weak.score, record: record(t, weak) }),
    });
  if (strong)
    out.push({
      id: `structure-strong-${strong.id}`,
      tone: 'good',
      text: t('They are at home in the {structure} structure.', { structure: t(strong.name) }),
      evidence: t('{score}% over {record}', { score: strong.score, record: record(t, strong) }),
    });
  return out;
}

function readMistakes(d: OpponentDossier, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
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
      text: t('Most of their errors come in the {phase}.', { phase }),
      evidence: others.length
        ? t('{n} mistakes per 10 moves vs {others}', { n: wp.per10 ?? 0, others: others.join(', ') })
        : t('{n} mistakes per 10 moves', { n: wp.per10 ?? 0 }),
    });
  }
  const conv = m.conversion;
  const convEvidence = () => t('Converted {converted} of {chances} winning positions ({rate}%)', { converted: conv.converted, chances: conv.chances, rate: conv.rate ?? 0 });
  if (conv.rate !== null) {
    if (convertsPoorly(conv.rate, conv.chances))
      out.push({
        id: 'conversion',
        tone: 'bad',
        text: t('They let winning positions slip.'),
        evidence: convEvidence(),
      });
    else if (convertsWell(conv.rate, conv.chances))
      out.push({
        id: 'conversion',
        tone: 'good',
        text: t('Once ahead, they rarely let it go.'),
        evidence: convEvidence(),
      });
  }
  const cb = m.comeback;
  const cbEvidence = () => t('Saved {saved} of {chances} losing positions ({rate}%)', { saved: cb.saved, chances: cb.chances, rate: cb.rate ?? 0 });
  if (cb.rate !== null) {
    if (defendsStubbornly(cb.rate, cb.chances))
      out.push({
        id: 'comeback',
        tone: 'good',
        text: t('They fight back from worse positions: a good position is not a won game.'),
        evidence: cbEvidence(),
      });
    else if (collapsesWhenWorse(cb.rate, cb.chances))
      out.push({
        id: 'comeback',
        tone: 'bad',
        text: t('Once worse, they rarely recover.'),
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
  const slips = convertsPoorly(conv.rate, conv.chances);
  if (slips || collapsesWhenWorse(cb.rate, cb.chances)) verdict = 'leak';
  else if (convertsWell(conv.rate, conv.chances)) verdict = 'strength';
  const metric =
    conv.rate !== null && conv.chances >= MIN_CHANCES_METRIC
      ? t('{n}% converted', { n: conv.rate })
      : m.avgAccuracy !== null
        ? t('{n}% accuracy', { n: m.avgAccuracy })
        : null;
  const reason =
    verdict === 'leak'
      ? slips
        ? t('Winning positions slip away')
        : t('Rarely recovers once worse')
      : verdict === 'strength'
        ? t('Converts winning positions')
        : m.weakestPhase
          ? t('Most errors in the {phase}', { phase: t(PHASE[m.weakestPhase]) })
          : t('No clear pattern');
  return { insights: out, dim: { id: 'accuracy', label: t('Accuracy'), verdict, metric, reason } };
}

function readTime(d: OpponentDossier, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
  const tm = d.time;
  if (!tm || tm.games < 5) {
    // Losses on time are known from how games ended, even without clock data.
    if (losesOnTime(d.psychology))
      return {
        insights: [
          {
            id: 'flag-clock',
            tone: 'bad',
            text: t('Many of their losses are on time.'),
            evidence: t('{n}% of losses', { n: d.psychology.flagRate ?? 0 }),
          },
        ],
        dim: {
          id: 'clock',
          label: t('Clock'),
          verdict: 'leak',
          metric: null,
          reason: t('{n}% of losses on time', { n: d.psychology.flagRate ?? 0 }),
        },
      };
    return {
      insights: [{ id: 'no-clock', tone: 'neutral', text: t('Not enough games with clock data to judge time use.') }],
      dim: { id: 'clock', label: t('Clock'), verdict: 'unknown', metric: null, reason: t('No clock data') },
    };
  }
  const out: Insight[] = [];
  const drop = tm.timeTroubleScore.games >= 5 ? tm.timeTroubleScore.score - tm.noTimeTroubleScore.score : null;
  const flags = losesOnTime(d.psychology);
  if (tm.timeTroubleRate >= TIME_TROUBLE_OFTEN)
    out.push({
      id: 'trouble-often',
      tone: 'bad',
      text: t('They often get into time trouble: keep the position complex.'),
      evidence: tm.avgTimeTroubleMove
        ? t('{n}% of games, from about move {move}', { n: tm.timeTroubleRate, move: tm.avgTimeTroubleMove })
        : t('{n}% of games', { n: tm.timeTroubleRate }),
    });
  else if (tm.timeTroubleRate <= TIME_TROUBLE_RARE && !flags)
    out.push({
      id: 'trouble-rare',
      tone: 'good',
      text: t('They manage the clock well.'),
      evidence: t('Short of time in only {n}% of games', { n: tm.timeTroubleRate }),
    });
  if (drop !== null && drop <= -10)
    out.push({
      id: 'trouble-drop',
      tone: 'bad',
      text: t('Time trouble costs them points.'),
      evidence: t('{a}% with under 10% of the clock vs {b}% otherwise', { a: tm.timeTroubleScore.score, b: tm.noTimeTroubleScore.score }),
    });
  else if (drop !== null && drop >= 0)
    out.push({
      id: 'trouble-calm',
      tone: 'good',
      text: t('They hold up under time pressure.'),
      evidence: t('{a}% in time trouble vs {b}% otherwise', { a: tm.timeTroubleScore.score, b: tm.noTimeTroubleScore.score }),
    });
  if (flags)
    out.push({
      id: 'flag-clock',
      tone: 'bad',
      text: t('Many of their losses are on time.'),
      evidence: t('{n}% of losses', { n: d.psychology.flagRate ?? 0 }),
    });
  if (tm.avgOpeningTimeShare !== null && tm.avgOpeningTimeShare >= 25)
    out.push({
      id: 'slow-opening',
      tone: 'bad',
      text: t('They spend a lot of the clock in the opening.'),
      evidence: t('{n}% of the clock goes on the first 10 moves', { n: tm.avgOpeningTimeShare }),
    });
  if (out.length === 0)
    out.push({
      id: 'clock-normal',
      tone: 'neutral',
      text: t('Their time use is ordinary.'),
      evidence: t('{n}% of games in time trouble', { n: tm.timeTroubleRate }),
    });

  let verdict: Verdict = 'average';
  if (tm.timeTroubleRate >= TIME_TROUBLE_OFTEN || (drop !== null && drop <= -10) || flags) verdict = 'leak';
  else if (tm.timeTroubleRate <= TIME_TROUBLE_RARE) verdict = 'strength';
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
            : tm.timeTroubleRate >= TIME_TROUBLE_OFTEN
              ? t('Often short of time')
              : t('{n}% of losses on time', { n: d.psychology.flagRate ?? 0 })
          : verdict === 'strength'
            ? t('Rarely short of time')
            : t('Ordinary time use'),
    },
  };
}

function readPsychology(d: OpponentDossier, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
  const ps = d.psychology;
  const out: Insight[] = [];
  const O = d.overall.score;
  const post = ps.tilt.postLoss;
  const tiltDiff = tiltGap(d);
  if (tilts(tiltDiff))
    out.push({
      id: 'tilt',
      tone: 'bad',
      text: t('A loss carries over into their next game: the game after you beat them is your best chance.'),
      evidence: t('{a}% in the game after a loss vs {b}% overall ({n} games)', { a: post.score, b: O, n: post.games }),
    });
  else if (shakesOffLosses(tiltDiff))
    out.push({
      id: 'no-tilt',
      tone: 'good',
      text: t('They shake off losses.'),
      evidence: t('{a}% in the game after a loss vs {b}% overall', { a: post.score, b: O }),
    });
  const { early, late } = ps.session;
  const fade = sessionFade(ps);
  if (fades(fade))
    out.push({
      id: 'fade',
      tone: 'bad',
      text: t('They fade in long sessions.'),
      evidence: t('Games 1-3 of a session: {a}%, game 4 and later: {b}%', { a: early.score, b: late.score }),
    });
  if (ps.maxLossStreak >= LONG_LOSS_STREAK)
    out.push({
      id: 'streak',
      tone: 'bad',
      text: t('They keep playing through losing streaks.'),
      evidence: t('Longest run of losses: {n}', { n: ps.maxLossStreak }),
    });
  if (losesOnTime(ps))
    out.push({
      id: 'flag',
      tone: 'bad',
      text: t('Many of their losses are on time.'),
      evidence: ps.lostOnTimeNotWorse
        ? t('{n}% of losses, {k} of them in positions that were not worse', { n: ps.flagRate ?? 0, k: ps.lostOnTimeNotWorse })
        : t('{n}% of losses', { n: ps.flagRate ?? 0 }),
    });
  if (resignsEarly(ps))
    out.push({
      id: 'resign-early',
      tone: 'bad',
      text: t('They resign early.'),
      evidence: t('{n}% of losses by resignation, at move {move} on average', { n: ps.resignationRate ?? 0, move: ps.avgResignMove ?? 0 }),
    });
  const [vsHigher, , vsLower] = ps.byRatingGap;
  if (vsHigher && vsHigher.games >= 5 && vsHigher.score >= 50)
    out.push({
      id: 'giant-killer',
      tone: 'good',
      text: t('They play up to stronger opponents.'),
      evidence: t('{n}% against players 100+ points higher ({games} games)', { n: vsHigher.score, games: vsHigher.games }),
    });
  if (vsLower && vsLower.games >= 5 && vsLower.score < 60)
    out.push({
      id: 'upsets',
      tone: 'bad',
      text: t('They drop points to weaker opponents.'),
      evidence: t('{n}% against players 100+ points lower ({games} games)', { n: vsLower.score, games: vsLower.games }),
    });
  if (out.length === 0)
    out.push({
      id: 'steady',
      tone: 'neutral',
      text: t('Nothing unusual in how they handle wins, losses and long sessions.'),
    });

  let verdict: Verdict = 'unknown';
  if (tiltDiff !== null || fade !== null) {
    if (tilts(tiltDiff) || fades(fade)) verdict = 'leak';
    else if (shakesOffLosses(tiltDiff) && (fade === null || fade > -5)) verdict = 'strength';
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
            ? tilts(tiltDiff)
              ? t('Tilts after a loss')
              : t('Fades in long sessions')
            : verdict === 'strength'
              ? t('Shakes off losses')
              : tiltDiff !== null && !shakesOffLosses(tiltDiff)
                ? t('Small dip after a loss')
                : fade !== null && fade <= -5
                  ? t('Slightly weaker late in a session')
                  : t('No clear pattern'),
    },
  };
}

function readEndgames(d: OpponentDossier, t: Translator): { insights: Insight[]; dim: ProfileDimension } {
  const e = d.endgames;
  const O = d.overall.score;
  const out: Insight[] = [];
  if (e.reached.games < 5) {
    return {
      insights: [{ id: 'few-endgames', tone: 'neutral', text: t('Too few games reached an endgame to judge.') }],
      dim: { id: 'endgame', label: t('Endgames'), verdict: 'unknown', metric: null, reason: t('Few endgames') },
    };
  }
  const diff = endgameGap(d) ?? 0;
  const reachedEvidence = t('{a}% in games that reach an endgame vs {b}% overall', { a: e.reached.score, b: O });
  if (endgameStrong(diff))
    out.push({
      id: 'endgame-strong',
      tone: 'good',
      text: t('They get stronger as pieces come off.'),
      evidence: reachedEvidence,
    });
  else if (endgameWeak(diff))
    out.push({
      id: 'endgame-weak',
      tone: 'bad',
      text: t('They lose ground in the endgame.'),
      evidence: reachedEvidence,
    });
  const types = e.byType.filter((x) => x.games >= d.minGames).sort((a, b) => a.score - b.score);
  const worst = types[0];
  if (worst && worst.score <= ENDGAME_TYPE_WEAK)
    out.push({
      id: `type-${worst.type}`,
      tone: 'bad',
      text: t('{type} are a weak spot.', { type: t(worst.label) }),
      evidence: t('{score}% over {record}', { score: worst.score, record: record(t, worst) }),
    });
  const best = types[types.length - 1];
  if (best && best !== worst && best.score >= ENDGAME_TYPE_STRONG)
    out.push({
      id: `type-${best.type}`,
      tone: 'good',
      text: t('{type} go well for them.', { type: t(best.label) }),
      evidence: t('{score}% over {record}', { score: best.score, record: record(t, best) }),
    });
  if (e.down.games >= 5 && e.down.score >= 35)
    out.push({
      id: 'holds-worse',
      tone: 'good',
      text: t('They hold worse endgames well.'),
      evidence: t('{n}% when down material ({games} games)', { n: e.down.score, games: e.down.games }),
    });
  if (e.up.games >= 5 && e.up.score < 70)
    out.push({
      id: 'fails-better',
      tone: 'bad',
      text: t('They fail to win better endgames.'),
      evidence: t('{n}% when up material ({games} games)', { n: e.up.score, games: e.up.games }),
    });
  if (out.length === 0)
    out.push({
      id: 'endgame-even',
      tone: 'neutral',
      text: t('Their endgame results match their overall score.'),
      evidence: t('{a}% vs {b}%', { a: e.reached.score, b: O }),
    });

  const verdict: Verdict = endgameStrong(diff) ? 'strength' : endgameWeak(diff) ? 'leak' : 'average';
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

function readTraps(d: OpponentDossier, t: Translator): Insight[] {
  const out: Insight[] = [];
  for (const x of d.traps.fallen.slice(0, 2))
    out.push({
      id: `trap-${x.id}`,
      tone: 'bad',
      text: t('They fell for the {trap}.', { trap: t(x.name) }),
      evidence: plural(t, x.count, '{n} time', '{n} times'),
    });
  if (d.traps.earlyLosses.length >= 3)
    out.push({
      id: 'early-losses',
      tone: 'bad',
      text: t('They sometimes collapse before move 20.'),
      evidence: t('{n} losses within 20 moves', { n: d.traps.earlyLosses.length }),
    });
  if (d.traps.set.length)
    out.push({
      id: 'traps-set',
      tone: 'good',
      text: t('They catch opponents in known traps.'),
      evidence: d.traps.set.map((x) => `${t(x.name)} ×${x.count}`).join(', '),
    });
  return out;
}

const DIM_NAME: Record<DimensionId, string> = {
  openings: tk('the opening'),
  accuracy: tk('converting and defending'),
  clock: tk('the clock'),
  nerves: tk('handling losses'),
  endgame: tk('the endgame'),
};

function headline(dims: ProfileDimension[], d: OpponentDossier, t: Translator): string {
  const leaks = listJoin(t, dims.filter((x) => x.verdict === 'leak').map((x) => t(DIM_NAME[x.id])));
  const strengths = listJoin(t, dims.filter((x) => x.verdict === 'strength').map((x) => t(DIM_NAME[x.id])));
  if (d.overall.games < 10) return t('Only {n} games: treat every conclusion as a hint.', { n: d.overall.games });
  if (leaks && strengths) return t('Their weak spots are {leaks}; they are strong in {strengths}.', { leaks, strengths });
  if (leaks) return t('Their weak spots are {leaks}.', { leaks });
  if (strengths) return t('No clear weak spot, and they are strong in {strengths}. Aim for a middlegame you know well.', { strengths });
  return t('No clear weak spot. Aim for a middlegame you know well and outplay them move by move.');
}

export function readDossier(d: OpponentDossier, t: Translator = englishT): DossierReading {
  const openings = readOpenings(d, t);
  const mistakes = readMistakes(d, t);
  const time = readTime(d, t);
  const psychology = readPsychology(d, t);
  const endgames = readEndgames(d, t);
  const sections: Record<InsightSection, Insight[]> = {
    openings: openings.insights,
    errors: readErrors(d, t),
    structures: readStructures(d, t),
    mistakes: mistakes.insights,
    time: time.insights,
    psychology: psychology.insights,
    endgames: endgames.insights,
    traps: readTraps(d, t),
  };
  const profile = [openings.dim, mistakes.dim, time.dim, psychology.dim, endgames.dim];
  return {
    headline: headline(profile, d, t),
    profile,
    sections,
    plan: d.plan,
  };
}

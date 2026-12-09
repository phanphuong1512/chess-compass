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
const COLOUR: Record<Side, string> = { w: 'White', b: 'Black' };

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
const record = (t: Tally) => `${t.games} games, ${t.wins}W ${t.draws}D ${t.losses}L`;
const phaseName = { opening: 'opening', middlegame: 'middlegame', endgame: 'endgame' } as const;

function listJoin(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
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

function readOpenings(d: OpponentDossier, w: Words, p: Perspective): { insights: Insight[]; dim: ProfileDimension } {
  const out: Insight[] = [];
  const { worst, best } = openingCalls(d);
  for (const c of worst) {
    out.push({
      id: `opening-worst-${c.side}`,
      tone: 'bad',
      text:
        p === 'self'
          ? `As ${COLOUR[c.side]}, the ${c.stat.name} is your weakest opening.`
          : `As ${COLOUR[c.side]}, they struggle in the ${c.stat.name}.`,
      evidence: `${c.stat.score}% over ${record(c.stat)}, ${signed(c.delta)} points vs ${w.pos} ${COLOUR[c.side]} average`,
    });
  }
  for (const c of best) {
    out.push({
      id: `opening-best-${c.side}`,
      tone: 'good',
      text:
        p === 'self'
          ? `As ${COLOUR[c.side]}, the ${c.stat.name} works best for you.`
          : `As ${COLOUR[c.side]}, the ${c.stat.name} is their best weapon.`,
      evidence: `${c.stat.score}% over ${record(c.stat)}, ${signed(c.delta)} points vs ${w.pos} ${COLOUR[c.side]} average`,
    });
  }
  const gap = d.sides.w.score - d.sides.b.score;
  if (d.sides.w.games >= 5 && d.sides.b.games >= 5 && Math.abs(gap) >= 8) {
    const strong: Side = gap > 0 ? 'w' : 'b';
    const weak: Side = strong === 'w' ? 'b' : 'w';
    out.push({
      id: 'colour-gap',
      tone: 'neutral',
      text: `${w.Sub} score clearly better with ${COLOUR[strong]} than with ${COLOUR[weak]}.`,
      evidence: `${COLOUR[strong]} ${d.sides[strong].score}% vs ${COLOUR[weak]} ${d.sides[weak].score}%`,
    });
  }
  const top = d.openings.asWhiteFirstMoves[0];
  if (top && top.share >= 80 && top.games >= 10) {
    out.push({
      id: 'first-move',
      tone: 'neutral',
      text:
        p === 'self'
          ? `You open 1.${top.san} in almost every White game, so opponents can prepare for it.`
          : `They open 1.${top.san} in almost every White game: easy to prepare for.`,
      evidence: `${top.share}% of White games`,
    });
  }
  if (out.length === 0) {
    out.push({
      id: 'openings-even',
      tone: 'neutral',
      text: `No opening stands out: ${w.pos} results are decided later in the game.`,
    });
  }

  const repeatErrors = d.openingErrors.length;
  let verdict: Verdict = 'average';
  if (worst.length > 0 || repeatErrors >= 2) verdict = 'leak';
  else if (best.length > 0) verdict = 'strength';
  const reason =
    worst.length > 0
      ? `${worst[0].stat.name} as ${COLOUR[worst[0].side]}: ${worst[0].stat.score}%`
      : repeatErrors >= 2
        ? `${repeatErrors} opening mistakes repeated`
        : best.length > 0
          ? `${best[0].stat.name} as ${COLOUR[best[0].side]}: ${best[0].stat.score}%`
          : 'No opening far from average';
  return {
    insights: out,
    dim: {
      id: 'openings',
      label: 'Openings',
      verdict,
      metric: worst[0] ? `${signed(worst[0].delta)} pts` : best[0] ? `${signed(best[0].delta)} pts` : null,
      reason,
    },
  };
}

function readErrors(d: OpponentDossier, w: Words, p: Perspective): Insight[] {
  return d.openingErrors.slice(0, 3).map((e) => {
    const move = `${e.moveNumber}${e.side === 'w' ? '.' : '...'}${e.san}`;
    const where = e.line.length ? ` after ${formatLine(e.line)}` : '';
    return {
      id: `err-${e.side}-${e.line.join('')}-${e.san}`,
      tone: 'bad' as const,
      text: p === 'self' ? `You keep playing ${move}${where}.` : `They keep playing ${move}${where}.`,
      evidence:
        e.kind === 'eval'
          ? `${e.count} of ${e.reached} times, −${e.avgLoss}% win chance each time`
          : `${e.count} games, ${w.pos} score ${e.score}% after it`,
    };
  });
}

function readStructures(d: OpponentDossier, w: Words): Insight[] {
  const out: Insight[] = [];
  const weak = d.structures.weakest[0];
  const strong = d.structures.strongest[0];
  if (weak)
    out.push({
      id: `structure-weak-${weak.id}`,
      tone: 'bad',
      text: `${w.Sub} handle the ${weak.name} structure badly.`,
      evidence: `${weak.score}% over ${record(weak)}`,
    });
  if (strong)
    out.push({
      id: `structure-strong-${strong.id}`,
      tone: 'good',
      text: `${w.Sub} are at home in the ${strong.name} structure.`,
      evidence: `${strong.score}% over ${record(strong)}`,
    });
  return out;
}

function readMistakes(d: OpponentDossier, w: Words, p: Perspective): { insights: Insight[]; dim: ProfileDimension } {
  const m = d.mistakes;
  if (!m) {
    return {
      insights: [
        {
          id: 'no-evals',
          tone: 'neutral',
          text: 'No engine evaluations yet: run the engine scan to see where the mistakes happen.',
        },
      ],
      dim: { id: 'accuracy', label: 'Accuracy', verdict: 'unknown', metric: null, reason: 'Needs an engine scan' },
    };
  }
  const out: Insight[] = [];
  if (m.weakestPhase) {
    const wp = m.perPhase[m.weakestPhase];
    const others = (['opening', 'middlegame', 'endgame'] as const)
      .filter((ph) => ph !== m.weakestPhase && m.perPhase[ph].per10 !== null)
      .map((ph) => `${phaseName[ph]} ${m.perPhase[ph].per10}`);
    out.push({
      id: 'weakest-phase',
      tone: 'bad',
      text: `Most of ${w.pos} errors come in the ${phaseName[m.weakestPhase]}.`,
      evidence: `${wp.per10} mistakes per 10 moves${others.length ? ` vs ${others.join(', ')}` : ''}`,
    });
  }
  const conv = m.conversion;
  if (conv.rate !== null && conv.chances >= 5) {
    if (conv.rate < 60)
      out.push({
        id: 'conversion',
        tone: 'bad',
        text: `${w.Sub} let winning positions slip.`,
        evidence: `Converted ${conv.converted} of ${conv.chances} winning positions (${conv.rate}%)`,
      });
    else if (conv.rate >= 80)
      out.push({
        id: 'conversion',
        tone: 'good',
        text: `Once ahead, ${w.sub} rarely let it go.`,
        evidence: `Converted ${conv.converted} of ${conv.chances} winning positions (${conv.rate}%)`,
      });
  }
  const cb = m.comeback;
  if (cb.rate !== null && cb.chances >= 5) {
    if (cb.rate >= 30)
      out.push({
        id: 'comeback',
        tone: 'good',
        text:
          p === 'self'
            ? 'You fight back well from worse positions.'
            : 'They fight back from worse positions: a good position is not a won game.',
        evidence: `Saved ${cb.saved} of ${cb.chances} losing positions (${cb.rate}%)`,
      });
    else if (cb.rate <= 10)
      out.push({
        id: 'comeback',
        tone: 'bad',
        text: `Once worse, ${w.sub} rarely recover.`,
        evidence: `Saved ${cb.saved} of ${cb.chances} losing positions (${cb.rate}%)`,
      });
  }
  if (m.firstMistakeMove !== null) {
    out.push({
      id: 'first-mistake',
      tone: 'neutral',
      text: `The first real mistake usually comes around move ${m.firstMistakeMove}.`,
    });
  }

  let verdict: Verdict = 'average';
  if (conv.rate !== null && conv.chances >= 5 && conv.rate < 60) verdict = 'leak';
  else if (cb.rate !== null && cb.chances >= 5 && cb.rate <= 10) verdict = 'leak';
  else if (conv.rate !== null && conv.chances >= 5 && conv.rate >= 80) verdict = 'strength';
  const metric = conv.rate !== null && conv.chances >= 5 ? `${conv.rate}% converted` : m.avgAccuracy !== null ? `${m.avgAccuracy}% accuracy` : null;
  const reason =
    verdict === 'leak'
      ? conv.rate !== null && conv.rate < 60
        ? 'Winning positions slip away'
        : 'Rarely recovers once worse'
      : verdict === 'strength'
        ? 'Converts winning positions'
        : m.weakestPhase
          ? `Most errors in the ${phaseName[m.weakestPhase]}`
          : 'No clear pattern';
  return { insights: out, dim: { id: 'accuracy', label: 'Accuracy', verdict, metric, reason } };
}

function readTime(d: OpponentDossier, w: Words, p: Perspective): { insights: Insight[]; dim: ProfileDimension } {
  const t = d.time;
  if (!t || t.games < 5) {
    return {
      insights: [{ id: 'no-clock', tone: 'neutral', text: 'Not enough games with clock data to judge time use.' }],
      dim: { id: 'clock', label: 'Clock', verdict: 'unknown', metric: null, reason: 'No clock data' },
    };
  }
  const out: Insight[] = [];
  const drop = t.timeTroubleScore.games >= 5 ? t.timeTroubleScore.score - t.noTimeTroubleScore.score : null;
  if (t.timeTroubleRate >= 25)
    out.push({
      id: 'trouble-often',
      tone: 'bad',
      text:
        p === 'self'
          ? 'You get into time trouble too often.'
          : 'They often get into time trouble: keep the position complex.',
      evidence: `${t.timeTroubleRate}% of games${t.avgTimeTroubleMove ? `, from about move ${t.avgTimeTroubleMove}` : ''}`,
    });
  else if (t.timeTroubleRate <= 10)
    out.push({
      id: 'trouble-rare',
      tone: 'good',
      text: `${w.Sub} manage the clock well.`,
      evidence: `Short of time in only ${t.timeTroubleRate}% of games`,
    });
  if (drop !== null && drop <= -10)
    out.push({
      id: 'trouble-drop',
      tone: 'bad',
      text: `Time trouble costs ${w.obj} points.`,
      evidence: `${t.timeTroubleScore.score}% with under 10% of the clock vs ${t.noTimeTroubleScore.score}% otherwise`,
    });
  else if (drop !== null && drop >= 0)
    out.push({
      id: 'trouble-calm',
      tone: 'good',
      text: `${w.Sub} hold up under time pressure.`,
      evidence: `${t.timeTroubleScore.score}% in time trouble vs ${t.noTimeTroubleScore.score}% otherwise`,
    });
  if (t.avgOpeningTimeShare !== null && t.avgOpeningTimeShare >= 25)
    out.push({
      id: 'slow-opening',
      tone: 'bad',
      text: `${w.Sub} spend a lot of the clock in the opening.`,
      evidence: `${t.avgOpeningTimeShare}% of the clock goes on the first 10 moves`,
    });
  if (out.length === 0)
    out.push({ id: 'clock-normal', tone: 'neutral', text: `${w.Pos} time use is ordinary.`, evidence: `${t.timeTroubleRate}% of games in time trouble` });

  let verdict: Verdict = 'average';
  if (t.timeTroubleRate >= 25 || (drop !== null && drop <= -10)) verdict = 'leak';
  else if (t.timeTroubleRate <= 10) verdict = 'strength';
  return {
    insights: out,
    dim: {
      id: 'clock',
      label: 'Clock',
      verdict,
      metric: `${t.timeTroubleRate}% in time trouble`,
      reason:
        verdict === 'leak'
          ? drop !== null && drop <= -10
            ? `Score drops to ${t.timeTroubleScore.score}% in time trouble`
            : 'Often short of time'
          : verdict === 'strength'
            ? 'Rarely short of time'
            : 'Ordinary time use',
    },
  };
}

function readPsychology(d: OpponentDossier, w: Words, p: Perspective): { insights: Insight[]; dim: ProfileDimension } {
  const ps = d.psychology;
  const out: Insight[] = [];
  const O = d.overall.score;
  const post = ps.tilt.postLoss;
  const tiltDiff = post.games >= 8 ? post.score - O : null;
  if (tiltDiff !== null && tiltDiff <= -8)
    out.push({
      id: 'tilt',
      tone: 'bad',
      text:
        p === 'self'
          ? 'A loss carries over into your next game.'
          : 'A loss carries over into their next game: the game after you beat them is your best chance.',
      evidence: `${post.score}% in the game after a loss vs ${O}% overall (${post.games} games)`,
    });
  else if (tiltDiff !== null && tiltDiff >= -2)
    out.push({
      id: 'no-tilt',
      tone: 'good',
      text: `${w.Sub} shake off losses.`,
      evidence: `${post.score}% in the game after a loss vs ${O}% overall`,
    });
  const { early, late } = ps.session;
  const fade = early.games >= 5 && late.games >= 5 ? late.score - early.score : null;
  if (fade !== null && fade <= -12)
    out.push({
      id: 'fade',
      tone: 'bad',
      text: `${w.Sub} fade in long sessions.`,
      evidence: `Games 1-3 of a session: ${early.score}%, game 4 and later: ${late.score}%`,
    });
  if (ps.maxLossStreak >= 6)
    out.push({
      id: 'streak',
      tone: 'bad',
      text: `${w.Sub} keep playing through losing streaks.`,
      evidence: `Longest run of losses: ${ps.maxLossStreak}`,
    });
  if (ps.flagRate !== null && ps.flagRate > 15)
    out.push({
      id: 'flag',
      tone: 'bad',
      text: `Many of ${w.pos} losses are on time.`,
      evidence: `${ps.flagRate}% of losses${ps.lostOnTimeNotWorse ? `, ${ps.lostOnTimeNotWorse} of them in positions that were not worse` : ''}`,
    });
  if (ps.avgResignMove !== null && ps.avgResignMove <= 30 && (ps.resignationRate ?? 0) > 30)
    out.push({
      id: 'resign-early',
      tone: 'bad',
      text: `${w.Sub} resign early.`,
      evidence: `${ps.resignationRate}% of losses by resignation, at move ${ps.avgResignMove} on average`,
    });
  const [vsHigher, , vsLower] = ps.byRatingGap;
  if (vsHigher && vsHigher.games >= 5 && vsHigher.score >= 50)
    out.push({
      id: 'giant-killer',
      tone: 'good',
      text: `${w.Sub} play up to stronger opponents.`,
      evidence: `${vsHigher.score}% against players 100+ points higher (${vsHigher.games} games)`,
    });
  if (vsLower && vsLower.games >= 5 && vsLower.score < 60)
    out.push({
      id: 'upsets',
      tone: 'bad',
      text: `${w.Sub} drop points to weaker opponents.`,
      evidence: `${vsLower.score}% against players 100+ points lower (${vsLower.games} games)`,
    });
  if (out.length === 0) out.push({ id: 'steady', tone: 'neutral', text: `Nothing unusual in how ${w.sub} handle wins, losses and long sessions.` });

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
      label: 'Nerves',
      verdict,
      metric: post.games >= 8 ? `${post.score}% after a loss` : null,
      reason:
        verdict === 'unknown'
          ? 'Too few games in a row'
          : verdict === 'leak'
            ? tiltDiff !== null && tiltDiff <= -8
              ? 'Tilts after a loss'
              : 'Fades in long sessions'
            : verdict === 'strength'
              ? 'Shakes off losses'
              : 'Small dip after a loss',
    },
  };
}

function readEndgames(d: OpponentDossier, w: Words): { insights: Insight[]; dim: ProfileDimension } {
  const e = d.endgames;
  const O = d.overall.score;
  const out: Insight[] = [];
  if (e.reached.games < 5) {
    return {
      insights: [{ id: 'few-endgames', tone: 'neutral', text: 'Too few games reached an endgame to judge.' }],
      dim: { id: 'endgame', label: 'Endgames', verdict: 'unknown', metric: null, reason: 'Few endgames' },
    };
  }
  const diff = e.reached.score - O;
  if (diff >= 5)
    out.push({
      id: 'endgame-strong',
      tone: 'good',
      text: `${w.Sub} get stronger as pieces come off.`,
      evidence: `${e.reached.score}% in games that reach an endgame vs ${O}% overall`,
    });
  else if (diff <= -8)
    out.push({
      id: 'endgame-weak',
      tone: 'bad',
      text: `${w.Sub} lose ground in the endgame.`,
      evidence: `${e.reached.score}% in games that reach an endgame vs ${O}% overall`,
    });
  const types = e.byType.filter((t) => t.games >= d.minGames).sort((a, b) => a.score - b.score);
  const worst = types[0];
  if (worst && worst.score <= 40)
    out.push({ id: `type-${worst.type}`, tone: 'bad', text: `${worst.label} are a weak spot.`, evidence: `${worst.score}% over ${record(worst)}` });
  const best = types[types.length - 1];
  if (best && best !== worst && best.score >= 65)
    out.push({ id: `type-${best.type}`, tone: 'good', text: `${best.label} go well for ${w.obj}.`, evidence: `${best.score}% over ${record(best)}` });
  if (e.down.games >= 5 && e.down.score >= 35)
    out.push({ id: 'holds-worse', tone: 'good', text: `${w.Sub} hold worse endgames well.`, evidence: `${e.down.score}% when down material (${e.down.games} games)` });
  if (e.up.games >= 5 && e.up.score < 70)
    out.push({ id: 'fails-better', tone: 'bad', text: `${w.Sub} fail to win better endgames.`, evidence: `${e.up.score}% when up material (${e.up.games} games)` });
  if (out.length === 0) out.push({ id: 'endgame-even', tone: 'neutral', text: `${w.Pos} endgame results match ${w.pos} overall score.`, evidence: `${e.reached.score}% vs ${O}%` });

  const verdict: Verdict = diff >= 5 ? 'strength' : diff <= -8 ? 'leak' : 'average';
  return {
    insights: out,
    dim: {
      id: 'endgame',
      label: 'Endgames',
      verdict,
      metric: `${e.reached.score}% in endgames`,
      reason: verdict === 'strength' ? `${signed(diff)} pts vs overall` : verdict === 'leak' ? `${signed(diff)} pts vs overall` : 'Close to overall score',
    },
  };
}

function readTraps(d: OpponentDossier, w: Words): Insight[] {
  const out: Insight[] = [];
  for (const t of d.traps.fallen.slice(0, 2))
    out.push({ id: `trap-${t.id}`, tone: 'bad', text: `${w.Sub} fell for the ${t.name}.`, evidence: `${t.count} time${t.count > 1 ? 's' : ''}` });
  if (d.traps.earlyLosses.length >= 3)
    out.push({
      id: 'early-losses',
      tone: 'bad',
      text: `${w.Sub} sometimes collapse before move 20.`,
      evidence: `${d.traps.earlyLosses.length} losses within 20 moves`,
    });
  if (d.traps.set.length)
    out.push({ id: 'traps-set', tone: 'good', text: `${w.Sub} catch opponents in known traps.`, evidence: d.traps.set.map((t) => `${t.name} ×${t.count}`).join(', ') });
  return out;
}

function selfPlan(d: OpponentDossier, dims: ProfileDimension[], sections: Record<InsightSection, Insight[]>): PlanItem[] {
  const plan: PlanItem[] = [];
  const { worst, best } = openingCalls(d);
  for (const c of worst) {
    plan.push({
      id: `fix-opening-${c.side}`,
      priority: 90 - c.stat.score / 4,
      tone: 'exploit',
      title: `Work on the ${c.stat.name} as ${COLOUR[c.side]}`,
      detail: 'Replay those games to see where it goes wrong, then build or drill your line for it in My Repertoire.',
      evidence: `${c.stat.score}% over ${record(c.stat)}, ${signed(c.delta)} points vs your ${COLOUR[c.side]} average`,
    });
  }
  for (const e of d.openingErrors.slice(0, 2)) {
    const move = `${e.moveNumber}${e.side === 'w' ? '.' : '...'}${e.san}`;
    plan.push({
      id: `fix-error-${e.side}-${e.line.join('')}-${e.san}`,
      priority: 86,
      tone: 'exploit',
      title: `Stop playing ${move}${e.line.length ? ` after ${formatLine(e.line)}` : ''}`,
      detail: 'Add the better move to your repertoire so it gets drilled.',
      evidence: e.kind === 'eval' ? `${e.count} of ${e.reached} times, −${e.avgLoss}% win chance each time` : `${e.count} games, ${e.score}% after it`,
    });
  }
  const dim = (id: DimensionId) => dims.find((x) => x.id === id);
  const t = d.time;
  if (dim('clock')?.verdict === 'leak' && t) {
    plan.push({
      id: 'fix-clock',
      priority: 80,
      tone: 'exploit',
      title: 'Use less time early so you are not rushed later',
      detail: 'Play known opening moves quickly and set yourself a time check at move 20.',
      evidence: `Time trouble in ${t.timeTroubleRate}% of games; ${t.timeTroubleScore.score}% in them vs ${t.noTimeTroubleScore.score}% otherwise`,
    });
  }
  const ps = d.psychology;
  if (sections.psychology.some((i) => i.id === 'tilt')) {
    plan.push({
      id: 'fix-tilt',
      priority: 78,
      tone: 'exploit',
      title: 'Take a break after a loss',
      detail: 'The next game after a loss goes clearly worse. Stop after two losses in a row.',
      evidence: `${ps.tilt.postLoss.score}% after a loss vs ${d.overall.score}% overall`,
    });
  }
  if (sections.psychology.some((i) => i.id === 'fade')) {
    plan.push({
      id: 'fix-fade',
      priority: 66,
      tone: 'exploit',
      title: 'Keep sessions short',
      detail: 'Your results drop from the fourth game of a session.',
      evidence: `${ps.session.early.score}% in games 1-3 vs ${ps.session.late.score}% later`,
    });
  }
  const m = d.mistakes;
  if (m && m.conversion.rate !== null && m.conversion.chances >= 5 && m.conversion.rate < 60) {
    plan.push({
      id: 'fix-conversion',
      priority: 76,
      tone: 'exploit',
      title: 'Practise converting winning positions',
      detail: 'When ahead, trade pieces, remove counterplay and stop looking for a knockout.',
      evidence: `${m.conversion.converted} of ${m.conversion.chances} winning positions converted`,
    });
  }
  if (m?.weakestPhase) {
    const wp = m.perPhase[m.weakestPhase];
    plan.push({
      id: 'fix-phase',
      priority: 60,
      tone: 'exploit',
      title: `Train the ${phaseName[m.weakestPhase]}`,
      detail:
        m.weakestPhase === 'opening'
          ? 'Drill your repertoire lines until the first 12 moves are automatic.'
          : m.weakestPhase === 'middlegame'
            ? 'Blunder Review and Puzzles target exactly these positions.'
            : 'Study basic rook and pawn endings; most points leak there.',
      evidence: `${wp.per10} mistakes per 10 moves in the ${phaseName[m.weakestPhase]}`,
    });
  }
  if (dim('endgame')?.verdict === 'leak') {
    plan.push({
      id: 'fix-endgame',
      priority: 64,
      tone: 'exploit',
      title: 'Study endgames',
      detail: sections.endgames.find((i) => i.id.startsWith('type-') && i.tone === 'bad')?.text ?? 'You score below your average once the queens come off.',
      evidence: `${d.endgames.reached.score}% in endgames vs ${d.overall.score}% overall`,
    });
  }
  for (const tr of d.traps.fallen.slice(0, 1)) {
    plan.push({
      id: `fix-trap-${tr.id}`,
      priority: 70,
      tone: 'exploit',
      title: `Learn the ${tr.name}`,
      detail: 'You have fallen for it in your own games; add the refutation to your repertoire.',
      evidence: `${tr.count} time${tr.count > 1 ? 's' : ''}`,
    });
  }
  for (const c of best.slice(0, 1)) {
    plan.push({
      id: `keep-opening-${c.side}`,
      priority: 40,
      tone: 'avoid',
      title: `Keep steering into the ${c.stat.name} as ${COLOUR[c.side]}`,
      detail: 'It is where you score best with this colour.',
      evidence: `${c.stat.score}% over ${record(c.stat)}`,
    });
  }
  return plan.sort((a, b) => b.priority - a.priority);
}

const DIM_NAME: Record<DimensionId, string> = {
  openings: 'the opening',
  accuracy: 'converting and defending',
  clock: 'the clock',
  nerves: 'handling losses',
  endgame: 'the endgame',
};

function headline(p: Perspective, dims: ProfileDimension[], d: OpponentDossier): string {
  const leaks = dims.filter((x) => x.verdict === 'leak').map((x) => DIM_NAME[x.id]);
  const strengths = dims.filter((x) => x.verdict === 'strength').map((x) => DIM_NAME[x.id]);
  if (d.overall.games < 10) return `Only ${d.overall.games} games: treat every conclusion as a hint.`;
  if (p === 'self') {
    if (leaks.length && strengths.length) return `You lose most points in ${listJoin(leaks)}; you are strong in ${listJoin(strengths)}.`;
    if (leaks.length) return `You lose most points in ${listJoin(leaks)}.`;
    if (strengths.length) return `No clear leak. Your strength is ${listJoin(strengths)}.`;
    return 'No clear leak in these games. Progress will come from better calculation in the middlegame.';
  }
  if (leaks.length && strengths.length) return `Their weak spots are ${listJoin(leaks)}; they are strong in ${listJoin(strengths)}.`;
  if (leaks.length) return `Their weak spots are ${listJoin(leaks)}.`;
  if (strengths.length) return `No clear weak spot, and they are strong in ${listJoin(strengths)}. Aim for a middlegame you know well.`;
  return 'No clear weak spot. Aim for a middlegame you know well and outplay them move by move.';
}

export function readDossier(d: OpponentDossier, perspective: Perspective): DossierReading {
  const w = wordsFor(perspective);
  const openings = readOpenings(d, w, perspective);
  const mistakes = readMistakes(d, w, perspective);
  const time = readTime(d, w, perspective);
  const psychology = readPsychology(d, w, perspective);
  const endgames = readEndgames(d, w);
  const sections: Record<InsightSection, Insight[]> = {
    openings: openings.insights,
    errors: readErrors(d, w, perspective),
    structures: readStructures(d, w),
    mistakes: mistakes.insights,
    time: time.insights,
    psychology: psychology.insights,
    endgames: endgames.insights,
    traps: readTraps(d, w),
  };
  const profile = [openings.dim, mistakes.dim, time.dim, psychology.dim, endgames.dim];
  return {
    perspective,
    headline: headline(perspective, profile, d),
    profile,
    sections,
    plan: perspective === 'self' ? selfPlan(d, profile, sections) : d.plan,
  };
}

import { englishT, type Translator } from '@/lib/i18n';
import { formatLine, type OpponentDossier, type PlanItem, type Side } from '@/lib/chess/dossier';

/* The scouting plan for one colour: what to do in each part of the game, and the one thing to remember. */

export type PlanGroupId = 'opening' | 'middlegame' | 'endgame' | 'mind';

export interface BattlePlan {
  headline: PlanItem | null;
  groups: Array<{ id: PlanGroupId; items: PlanItem[] }>;
}

const OPENING = /^(opening-|traps$|early-collapse$|predictable$|unpredictable$)/;
const MIDDLEGAME = /^(structure-|critical-moment$)/;
const ENDGAME = /^(endgame|drawish$)/;

/** `mySide` is the colour the user will play; the opponent's games with the other colour count. */
export function battlePlan(d: Pick<OpponentDossier, 'plan' | 'mistakes' | 'targetLines'>, mySide: Side, t: Translator = englishT): BattlePlan {
  const theirs: Side = mySide === 'w' ? 'b' : 'w';
  const groups: Record<PlanGroupId, PlanItem[]> = { opening: [], middlegame: [], endgame: [], mind: [] };

  const line = d.targetLines[theirs][0];
  if (line && line.games >= 3)
    groups.opening.push({
      id: `line-${theirs}`,
      priority: 70,
      tone: 'info',
      title: t('Expect {line}', { line: formatLine(line.moves.map((m) => m.san)) }),
      detail: t('The line they reach most often with this colour. Know it to the end.'),
      evidence: line.score === null ? t('{n} games', { n: line.games }) : t('{n} games, they scored {score}%', { n: line.games, score: line.score }),
    });

  for (const item of d.plan) {
    if (/^opening-(exploit|avoid|error)-/.test(item.id) && item.id.split('-')[2] !== theirs) continue;
    if (item.id === 'weak-phase') groups[d.mistakes?.weakestPhase ?? 'middlegame'].push(item);
    else if (OPENING.test(item.id)) groups.opening.push(item.id === 'predictable' ? { ...item, detail: '' } : item);
    else if (MIDDLEGAME.test(item.id)) groups.middlegame.push(item);
    else if (ENDGAME.test(item.id)) groups.endgame.push(item);
    else groups.mind.push(item);
  }
  for (const list of Object.values(groups)) list.sort((a, b) => b.priority - a.priority);

  // The headline differs by colour whenever there is opening evidence for it.
  const all = Object.values(groups).flat().sort((a, b) => b.priority - a.priority);
  const headline = groups.opening.find((i) => /^opening-(exploit|error)-/.test(i.id) || (i.id.startsWith('line-') && line.moves.length >= 4)) ?? all[0] ?? null;
  return { headline, groups: (['opening', 'middlegame', 'endgame', 'mind'] as const).map((id) => ({ id, items: groups[id].filter((i) => i !== headline) })) };
}

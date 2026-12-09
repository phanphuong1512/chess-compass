/**
 * Checks the endgame catalog against the Lichess tablebase (needs network):
 * every start position has the stated result for the side to move, and every
 * arrow in a lesson is a legal move from the start that keeps that result.
 *
 *   npx tsx scripts/endgame/verify.ts
 */
import { Chess } from 'chess.js';
import { POSITIONS } from '../../lib/endgame/catalog';
import { probe } from '../../lib/endgame/tablebase';
import { moveOutcome, outcomeOf } from '../../lib/endgame/judge';

async function main() {
  let failures = 0;
  for (const p of POSITIONS) {
    const pos = await probe(p.fen);
    const start = outcomeOf(pos.category);
    const want = p.goal === 'win' ? 'win' : 'draw';
    const problems: string[] = [];
    if (start !== want) problems.push(`start is ${start}, goal is ${p.goal}`);
    for (const step of p.lesson) {
      for (const a of step.arrows ?? []) {
        const c = new Chess(p.fen);
        try {
          c.move({ from: a.slice(0, 2), to: a.slice(2, 4) });
        } catch {
          problems.push(`arrow ${a} is not a legal move`);
          continue;
        }
        const m = pos.moves.find((x) => x.uci.slice(0, 4) === a);
        if (!m || moveOutcome(m) !== want) problems.push(`arrow ${a} does not keep the ${want}`);
      }
    }
    if (problems.length) failures++;
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${p.id}${problems.length ? ': ' + problems.join('; ') : ''}`);
    await new Promise((r) => setTimeout(r, 300));
  }
  if (failures) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

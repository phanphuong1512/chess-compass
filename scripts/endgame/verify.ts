/**
 * Checks the endgame catalog against the Lichess tablebase (needs network):
 * every start position has the stated result for the side to move, and every
 * move a lesson asks for keeps that result.
 *
 *   npx tsx scripts/endgame/verify.ts
 */
import { POSITIONS } from '../../lib/endgame/catalog';
import { guideFor } from '../../lib/endgame/guides';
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
    for (const step of guideFor(p).steps) {
      const here = await probe(step.fen);
      const m = here.moves.find((x) => x.uci === `${step.from}${step.to}${step.promotion ?? ''}`);
      if (!m || moveOutcome(m) !== want) problems.push(`${step.san} at ${step.fen} does not keep the ${want}`);
      await new Promise((r) => setTimeout(r, 150));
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

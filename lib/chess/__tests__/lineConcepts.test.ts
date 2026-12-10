import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeLineConcepts } from '../lineConcepts';
import { STARTING_FEN } from '../dag';

describe('lineConcepts', () => {
  it('returns curated attacking and defensive concepts for recognized openings', () => {
    const najdorf = analyzeLineConcepts(
      'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
      { eco: 'B90', name: 'Sicilian Defense: Najdorf Variation' }
    );
    assert.equal(najdorf.source, 'opening');
    assert.equal(najdorf.title, 'Sicilian Defense: Najdorf');
    assert.ok(najdorf.white.attack.length > 10);
    assert.ok(najdorf.white.defense.length > 10);
    assert.ok(najdorf.black.attack.length > 10);
    assert.ok(najdorf.black.defense.length > 10);

    const vienna = analyzeLineConcepts(
      'rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2',
      { eco: 'C25', name: 'Vienna Game' }
    );
    assert.equal(vienna.source, 'opening');
    assert.equal(vienna.title, 'Vienna Game');
  });

  it('falls back to pawn structure concepts when no curated opening matches', () => {
    const iqpFen = 'r1bq1rk1/pp3ppp/2n1pn2/3p4/3P4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 10';
    const res = analyzeLineConcepts(iqpFen, null);
    assert.equal(res.source, 'structure');
    assert.ok(res.structureName);
    assert.ok(res.white.attack.length > 10);
    assert.ok(res.black.defense.length > 10);
  });

  it('falls back to positional concepts for arbitrary or starting positions', () => {
    const startRes = analyzeLineConcepts(STARTING_FEN, null);
    assert.equal(startRes.source, 'position');
    assert.ok(startRes.white.attack.length > 10);
    assert.ok(startRes.black.defense.length > 10);
  });
});

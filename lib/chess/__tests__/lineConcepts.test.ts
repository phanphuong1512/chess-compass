import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeLineConcepts } from '../lineConcepts';
import { STARTING_FEN } from '../dag';

describe('lineConcepts', () => {
  it('returns curated attacking and defensive concepts for recognized openings', () => {
    const najdorf = analyzeLineConcepts(
      'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
      { eco: 'B90', name: 'Sicilian Defense: Najdorf Variation' },
    );
    assert.equal(najdorf.source, 'opening');
    assert.equal(najdorf.title, 'Sicilian Defense: Najdorf');
    assert.ok(najdorf.typicalStructure);
    assert.ok(najdorf.structureNote);
    assert.ok(najdorf.white.attack.length > 10);
    assert.ok(najdorf.white.defense.length > 10);
    assert.ok(najdorf.white.motifs.length > 0);
    assert.ok(najdorf.black.attack.length > 10);
    assert.ok(najdorf.black.defense.length > 10);
    assert.ok(najdorf.black.motifs.length > 0);

    const vienna = analyzeLineConcepts(
      'rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2',
      { eco: 'C25', name: 'Vienna Game' },
    );
    assert.equal(vienna.source, 'opening');
    assert.equal(vienna.title, 'Vienna Game');
  });

  it("explains Carlsbad structure plans and motifs for Queen's Gambit Declined", () => {
    const qgd = analyzeLineConcepts(
      'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4',
      { eco: 'D35', name: "Queen's Gambit Declined" },
    );
    assert.equal(qgd.source, 'opening');
    assert.equal(qgd.title, "Queen's Gambit Declined");
    assert.ok(qgd.typicalStructure?.toLowerCase().includes('carlsbad'));
    assert.ok(qgd.structureNote?.toLowerCase().includes('carlsbad'));
    assert.ok(qgd.white.motifs.some((m) => m.includes('b4-b5')));
    assert.ok(qgd.black.motifs.some((m) => m.includes('...Ne4')));
  });

  it('detects live Carlsbad pawn structure from FEN without opening metadata', () => {
    // QGD Exchange Carlsbad: White has d4+e3 (no c-pawn); Black has c6+d5 (no e-pawn).
    const carlsbadFen = 'r1bq1rk1/pp1nbppp/2p2n2/3p2B1/3P4/2NBPN2/PPQ2PPP/R3K2R w KQ - 2 10';
    const res = analyzeLineConcepts(carlsbadFen, null);
    assert.equal(res.source, 'structure');
    assert.equal(res.structureName, 'Carlsbad');
    assert.ok(res.structureNote?.toLowerCase().includes('carlsbad'));
    assert.ok(res.white.motifs.some((m) => m.includes('b4-b5')));
    assert.ok(res.black.motifs.some((m) => m.includes('...Ne4')));
  });

  it('falls back to pawn structure concepts when no curated opening matches', () => {
    // True Isolated Queen Pawn (White has d4 with no c- or e-pawn).
    const iqpFen = 'r1bq1rk1/pp3ppp/2n1pn2/3p4/3P4/2NB1N2/PP3PPP/R1BQ1RK1 w - - 0 10';
    const res = analyzeLineConcepts(iqpFen, null);
    assert.equal(res.source, 'structure');
    assert.ok(res.structureName);
    assert.ok(res.white.attack.length > 10);
    assert.ok(res.black.defense.length > 10);
    assert.ok(res.white.motifs.length > 0);
  });

  it('returns clean generic-start state for STARTING_FEN when no opening is active', () => {
    const startRes = analyzeLineConcepts(STARTING_FEN, null);
    assert.equal(startRes.source, 'position');
    assert.equal(startRes.isGenericStart, true);
    assert.equal(startRes.white.motifs.length, 0);
  });
});

describe('structure plans go to the right side', () => {
  it('Najdorf ...e5: White plays for d5, Black contests it', () => {
    const c = analyzeLineConcepts('rn1qk2r/1p2bppp/p2pbn2/4p3/4P3/1NN1BP2/PPP3PP/R2QKB1R w KQkq - 1 9', { eco: 'B90', name: 'Sicilian Defense: Najdorf Variation' });
    assert.match(c.white.attack, /^Seize and occupy the weak d5 outpost/);
    assert.match(c.black.attack, /^Contest d5/);
  });
});

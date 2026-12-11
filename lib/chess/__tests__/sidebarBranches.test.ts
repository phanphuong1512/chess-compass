import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RepertoireDAG, STARTING_FEN } from '../dag';
import { extractRepertoireLines } from '../repertoireTree';
import { sidebarBranches } from '../sidebarBranches';

function rep(lines: string[]) {
  const dag = new RepertoireDAG();
  for (const l of lines) {
    let fen = STARTING_FEN;
    for (const san of l.split(' ')) fen = dag.addMove(fen, san, 'r').node.fen;
  }
  return extractRepertoireLines(dag, 'r');
}

test('splits at the first divergence, biggest branch first, with numbered labels', () => {
  const lines = rep([
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3',
    'e4 e5 Nf3 Nc6 Bc4 Be7 d4',
    'e4 e5 Nf3 d6 d4',
  ]);
  const b = sidebarBranches(lines);
  assert.deepEqual(b.map((x) => [x.label, x.lines.length]), [['2...Nc6', 3], ['2...d6 3.d4', 1]]);
  assert.ok(b[0].name && /Italian|Giuoco|Bishop|Knight/.test(b[0].name), String(b[0].name));
});

test('a single line is one branch', () => {
  const b = sidebarBranches(rep(['e4 e5 Nf3 Nc6 Bc4']));
  assert.equal(b.length, 1);
  assert.equal(b[0].lines.length, 1);
  assert.deepEqual(sidebarBranches([]), []);
});

test('nested branch names show only what is new below the parent', () => {
  const lines = rep([
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3',
  ]);
  const [bc5] = sidebarBranches(lines).filter((b) => b.label === '3...Bc5');
  assert.ok(bc5.fullName);
  for (const child of sidebarBranches(bc5.lines, bc5.fullName)) {
    assert.ok(!child.name || !child.name.startsWith(bc5.fullName!), String(child.name));
    assert.equal(child.startPly, 7);
  }
});

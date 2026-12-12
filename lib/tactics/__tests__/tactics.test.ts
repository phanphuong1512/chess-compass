import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  TACTIC_SECTIONS,
  TACTIC_TOPICS,
  nextTopic,
  tacticsCatalogTexts,
  topicById,
} from '../catalog';
import { checkTacticMove, playUci, solutionToSan } from '../session';
import {
  markExerciseSolved,
  overallProgress,
  parseTacticsProgress,
  resetTopicProgress,
  topicProgress,
} from '../progress';
import { vi } from '@/lib/i18n/vi';

test('catalog defines 2 sections, 18 topics, and 5 unique exercises per topic', () => {
  assert.equal(TACTIC_SECTIONS.length, 2);
  assert.equal(TACTIC_TOPICS.length, 18);

  const fundamental = TACTIC_TOPICS.filter((t) => t.section === 'fundamental');
  const advanced = TACTIC_TOPICS.filter((t) => t.section === 'advanced');
  assert.equal(fundamental.length, 8);
  assert.equal(advanced.length, 10);

  const topicIds = new Set<string>();
  const exerciseIds = new Set<string>();
  for (const topic of TACTIC_TOPICS) {
    assert.ok(!topicIds.has(topic.id), `duplicate topic id: ${topic.id}`);
    topicIds.add(topic.id);
    assert.equal(topic.exercises.length, 5, `topic ${topic.id} should have 5 exercises`);
    for (const ex of topic.exercises) {
      assert.ok(!exerciseIds.has(ex.id), `duplicate exercise id: ${ex.id}`);
      exerciseIds.add(ex.id);
    }
  }

  assert.equal(exerciseIds.size, 90);
  assert.equal(topicById('pin')?.lichessAngle, 'pin');
  assert.equal(topicById('nonexistent'), undefined);
  assert.equal(nextTopic('clearance'), null);
  assert.equal(nextTopic('x-ray')?.id, 'zugzwang');
});

test('every exercise FEN is valid, non-terminal, and every solution line is legal with odd ply', () => {
  for (const topic of TACTIC_TOPICS) {
    for (const ex of topic.exercises) {
      const board = new Chess(ex.fen);
      assert.ok(!board.isGameOver(), `${ex.id}: FEN is already game over`);

      const turn = board.turn();
      const opp = turn === 'w' ? 'b' : 'w';
      const oppKing = board.findPiece({ type: 'k', color: opp })[0];
      assert.ok(oppKing, `${ex.id}: missing opponent king`);
      assert.equal(
        board.attackers(oppKing, turn).length,
        0,
        `${ex.id}: opponent is already in check on side-to-move's turn`
      );

      assert.ok(ex.solution.length > 0 && ex.solution.length % 2 === 1, `${ex.id}: odd ply expected`);

      const san = solutionToSan(ex.fen, ex.solution);
      assert.equal(san.length, ex.solution.length);

      let currentFen = ex.fen;
      for (const uci of ex.solution) {
        const played = playUci(currentFen, uci);
        currentFen = played.fen;
      }

      if (ex.altFirstMoves) {
        for (const alt of ex.altFirstMoves) {
          assert.doesNotThrow(() => playUci(ex.fen, alt), `${ex.id}: invalid altFirstMove ${alt}`);
        }
      }
    }
  }
});

test('motif invariants hold for counter-check, double-check, and under-promotion', () => {
  for (const ex of topicById('counter-check')!.exercises) {
    const before = new Chess(ex.fen);
    assert.ok(before.inCheck(), `${ex.id}: player should start in check`);
    const after = new Chess(playUci(ex.fen, ex.solution[0]).fen);
    assert.ok(after.inCheck(), `${ex.id}: counter-check should deliver check`);
  }

  for (const ex of topicById('double-check')!.exercises) {
    const after = new Chess(playUci(ex.fen, ex.solution[0]).fen);
    const opp = after.turn();
    const attacker = opp === 'w' ? 'b' : 'w';
    const kingSq = after.findPiece({ type: 'k', color: opp })[0];
    assert.ok(kingSq);
    assert.ok(
      after.attackers(kingSq, attacker).length >= 2,
      `${ex.id}: expected >= 2 attackers giving double check`
    );
  }

  for (const ex of topicById('under-promotion')!.exercises) {
    const prom = ex.solution[0][4];
    assert.ok(
      prom === 'n' || prom === 'r' || prom === 'b',
      `${ex.id}: expected underpromotion piece n/r/b, got ${prom ?? 'none'}`
    );
  }
});

test('checkTacticMove handles multi-step replies, single-move solves, wrong moves, and mate alternatives', () => {
  const fork2 = topicById('fork')!.exercises[1]; // g5f7 -> h8g8 -> f7d6
  assert.deepEqual(checkTacticMove(fork2, fork2.fen, 0, 'g5f6'), { kind: 'wrong' });
  const step1 = checkTacticMove(fork2, fork2.fen, 0, 'g5f7');
  assert.deepEqual(step1, { kind: 'continue', reply: 'h8g8', next: 2 });

  const after1 = playUci(playUci(fork2.fen, 'g5f7').fen, 'h8g8').fen;
  assert.deepEqual(checkTacticMove(fork2, after1, 2, 'f7d6'), { kind: 'solved' });

  // Underpromotion 1-move Saavedra rejects queen promotion and accepts rook promotion
  const saavedra = topicById('under-promotion')!.exercises[1];
  assert.deepEqual(checkTacticMove(saavedra, saavedra.fen, 0, 'c7c8q'), { kind: 'wrong' });
  assert.deepEqual(checkTacticMove(saavedra, saavedra.fen, 0, 'c7c8r'), { kind: 'solved' });

  // Mate-in-1 alternative is accepted on final move
  const pin1 = topicById('pin')!.exercises[0];
  assert.deepEqual(checkTacticMove(pin1, pin1.fen, 0, 'invalid'), { kind: 'wrong' });
  assert.deepEqual(checkTacticMove(pin1, pin1.fen, 0, 'c2a4'), { kind: 'solved' });
});

test('progress helpers parse safely, track solved exercises, and compute totals', () => {
  assert.deepEqual(parseTacticsProgress(null), {});
  assert.deepEqual(parseTacticsProgress('not json'), {});
  assert.deepEqual(parseTacticsProgress('[]'), {});

  const parsed = parseTacticsProgress(JSON.stringify({ pin: ['pin-1', 'pin-1', '', 42], bad: 'x' }));
  assert.deepEqual(parsed, { pin: ['pin-1'] });

  const pinTopic = topicById('pin')!;
  let map = markExerciseSolved({}, 'pin', 'pin-1');
  map = markExerciseSolved(map, 'pin', 'pin-1');
  assert.equal(topicProgress(pinTopic, map).solved, 1);
  assert.equal(topicProgress(pinTopic, map).done, false);

  for (const ex of pinTopic.exercises) {
    map = markExerciseSolved(map, 'pin', ex.id);
  }
  assert.equal(topicProgress(pinTopic, map).done, true);

  const summary = overallProgress(TACTIC_TOPICS, map);
  assert.equal(summary.topicsDone, 1);
  assert.equal(summary.topicsTotal, 18);
  assert.equal(summary.exercisesSolved, 5);
  assert.equal(summary.exercisesTotal, 90);

  const cleared = resetTopicProgress(map, 'pin');
  assert.equal(topicProgress(pinTopic, cleared).solved, 0);
});

test('every catalog string has a Vietnamese translation in vi', () => {
  const missing = tacticsCatalogTexts().filter((key) => !(key in vi));
  assert.deepEqual(missing, []);
});

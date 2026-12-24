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
import { tacticGuide } from '../guides';
import type { TacticExercise } from '../types';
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

      // One lucky move must not pass an exercise: the learner plays at least two.
      assert.ok(ex.solution.length >= 3 && ex.solution.length % 2 === 1, `${ex.id}: odd ply >= 3 expected`);
      for (const text of [ex.look.en, ex.look.vi, ex.why.en, ex.why.vi]) assert.ok(text.trim(), `${ex.id}: empty text`);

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

test('the exercises of a topic get harder one by one', () => {
  for (const topic of TACTIC_TOPICS) {
    topic.exercises.reduce((prev, ex) => {
      assert.ok(ex.rating > prev, `${ex.id}: ${ex.rating} is not above ${prev}`);
      return ex.rating;
    }, 0);
  }
});

test('every topic has a lesson of legal moves with a goal and a reason in both languages', () => {
  for (const topic of TACTIC_TOPICS) {
    const { steps } = tacticGuide(topic.id);
    assert.ok(steps.length >= 2, `${topic.id}: the learner should play at least two moves`);
    for (const s of steps) {
      for (const text of [s.goal.en, s.goal.vi, s.why.en, s.why.vi]) assert.ok(text.trim(), `${topic.id} ${s.san}`);
    }
  }
});

test('motif invariants hold for counter-check, double-check, and under-promotion', () => {
  for (const ex of topicById('counter-check')!.exercises) {
    let fen = ex.fen;
    const answered = ex.solution.some((uci, i) => {
      const wasInCheck = new Chess(fen).inCheck();
      fen = playUci(fen, uci).fen;
      return i % 2 === 0 && wasInCheck && new Chess(fen).inCheck();
    });
    assert.ok(answered, `${ex.id}: a check should be answered with a check`);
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
    const yours = ex.solution.filter((_, i) => i % 2 === 0);
    assert.ok(
      yours.some((uci) => /[nrb]$/.test(uci.slice(4))),
      `${ex.id}: expected a promotion to n/r/b`
    );
  }
});

test('checkTacticMove handles replies, the last move, wrong moves, alternatives and other mates', () => {
  const ex: TacticExercise = {
    ...topicById('fork')!.exercises[0],
    fen: '6k1/5ppp/8/8/8/8/5PPP/RR4K1 w - - 0 1',
    solution: ['a1a8'],
    altFirstMoves: ['b1c1'],
  };
  assert.deepEqual(checkTacticMove(ex, ex.fen, 0, 'invalid'), { kind: 'wrong' });
  assert.deepEqual(checkTacticMove(ex, ex.fen, 0, 'a1a7'), { kind: 'wrong' });
  assert.deepEqual(checkTacticMove(ex, ex.fen, 0, 'a1a8'), { kind: 'solved' });
  assert.deepEqual(checkTacticMove(ex, ex.fen, 0, 'b1c1'), { kind: 'solved' });
  assert.deepEqual(checkTacticMove(ex, ex.fen, 0, 'b1b8'), { kind: 'solved' }); // another mate

  const fork = topicById('fork')!.exercises[0];
  const [first, reply, last] = fork.solution;
  assert.deepEqual(checkTacticMove(fork, fork.fen, 0, first), { kind: 'continue', reply, next: 2 });
  const later = playUci(playUci(fork.fen, first).fen, reply).fen;
  assert.deepEqual(checkTacticMove(fork, later, 2, last), { kind: 'solved' });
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
  for (const topic of TACTIC_TOPICS) assert.match(vi[topic.title], / \(.+\)$/, `${topic.id}: Vietnamese name (original name)`);
  const missing = tacticsCatalogTexts().filter((key) => !(key in vi));
  assert.deepEqual(missing, []);
});

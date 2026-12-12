import type { TacticTopic } from './types';

export const FUNDAMENTAL_TOPICS: TacticTopic[] = [
  {
    id: 'pin',
    section: 'fundamental',
    title: 'The Pin',
    subtitle: 'Pin it to win it',
    concept:
      'A pin restricts an enemy piece from moving because doing so would expose a more valuable piece—or the king—behind it.',
    lichessAngle: 'pin',
    exercises: [
      {
        id: 'pin-1',
        title: 'Pinning the queen to the king',
        fen: '4k3/p2q1ppp/8/8/8/2N5/PPB2PPP/6K1 w - - 0 1',
        solution: ['c2a4'],
        prompt: 'Pin Black’s queen directly to the king along a protected diagonal.',
        explanation:
          'Ba4 creates an absolute pin on the a4–e8 diagonal. Since Nc3 defends a4, Qxa4 drops the queen for a bishop and knight.',
      },
      {
        id: 'pin-2',
        title: 'Piling up on a pinned knight',
        fen: '4k3/1p3ppp/2n5/1B6/3P4/8/PP3PPP/6K1 w - - 0 1',
        solution: ['d4d5'],
        prompt: 'Black’s knight on c6 is pinned to the king. Attack it with a pawn.',
        explanation:
          'A pinned piece cannot move away. Pushing d4–d5 attacks the immobilized knight and wins it cleanly.',
      },
      {
        id: 'pin-3',
        title: 'Pinning the rook to the king',
        fen: '6k1/5rpp/8/8/8/1P1B4/5PPP/6K1 w - - 0 1',
        solution: ['d3c4'],
        prompt: 'Slide your bishop onto a guarded square to pin the rook.',
        explanation:
          'Bc4 pins the f7-rook to the g8-king while remaining protected by the b3-pawn, winning the exchange.',
      },
      {
        id: 'pin-4',
        title: 'Pinning a rook to the queen',
        fen: '4k3/pp3ppp/2q5/3r4/8/1QP4P/PP2BPP1/6K1 w - - 0 1',
        solution: ['e2f3'],
        prompt: 'Even without the king behind it, a rook can be pinned to a queen.',
        explanation:
          'Bf3 pins the d5-rook to the c6-queen while piling up a second attacker on d5.',
      },
      {
        id: 'pin-5',
        title: 'Pinning a knight to the king',
        fen: '3k1r2/3n1ppp/8/8/8/1B6/5PPP/3R2K1 w - - 0 1',
        solution: ['b3a4'],
        prompt: 'Pin the d7-knight to Black’s king along the a4–e8 diagonal.',
        explanation:
          'Ba4 creates an absolute pin against Kd8. Because Rd1 already attacks d7, the immobilized knight falls cleanly.',
      },
    ],
  },
  {
    id: 'skewer',
    section: 'fundamental',
    title: 'The Skewer',
    subtitle: 'Yum - skewers!',
    concept:
      'A skewer attacks a high-value piece (or the king) along a line so that when it steps aside, a valuable target behind it falls.',
    lichessAngle: 'skewer',
    exercises: [
      {
        id: 'skewer-1',
        title: 'Back-rank rook skewer',
        fen: '5k1q/5pp1/8/8/8/8/5PPP/R5K1 w - - 0 1',
        solution: ['a1a8', 'f8e7', 'a8h8'],
        prompt: 'Check the king on the eighth rank so the queen behind it cannot escape.',
        explanation:
          'Ra8+ skewers Black’s king and queen along the back rank. Once Ke7 gets out of check, Rxh8 wins the queen.',
      },
      {
        id: 'skewer-2',
        title: 'Long-diagonal bishop skewer',
        fen: '7r/6kp/6p1/6P1/8/4B3/7P/5RK1 w - - 0 1',
        solution: ['e3d4', 'g7g8', 'd4h8'],
        prompt: 'Attack the king along the h8-diagonal to pick off the rook in the corner.',
        explanation:
          'Bd4+ skewers the king and the h8-rook. Because Rf1 and g5 cut off all other squares, Kg8 is forced and Bxh8 wins the rook.',
      },
      {
        id: 'skewer-3',
        title: 'Central file queen skewer',
        fen: '3q4/2p1p3/8/3k4/8/8/5PPP/Q5K1 w - - 0 1',
        solution: ['a1d1'],
        prompt: 'Align your queen behind Black’s exposed king on the d-file.',
        explanation:
          'Qd1+ attacks the king and skewers the queen on d8 along the open d-file.',
      },
      {
        id: 'skewer-4',
        title: 'Sixth-rank rook skewer',
        fen: '8/p7/q2k4/8/8/8/5PP1/6KR w - - 0 1',
        solution: ['h1h6'],
        prompt: 'Use the rook to skewer the king and queen along the sixth rank.',
        explanation:
          'Rh6+ forces Black’s king out of check, leaving the a6-queen undefended behind it.',
      },
      {
        id: 'skewer-5',
        title: 'Diagonal bishop-rook skewer',
        fen: '5r2/6pp/3k4/8/8/8/5PPP/2B3K1 w - - 0 1',
        solution: ['c1a3'],
        prompt: 'Check the king along the a3–f8 diagonal to win the rook behind it.',
        explanation:
          'Ba3+ attacks the king on d6 and skewers the f8-rook directly behind it.',
      },
    ],
  },
  {
    id: 'fork',
    section: 'fundamental',
    title: 'The Fork',
    subtitle: 'Use the fork, Luke',
    concept:
      'A fork uses a single piece to attack two or more enemy targets at once so the opponent cannot save everything.',
    lichessAngle: 'fork',
    exercises: [
      {
        id: 'fork-1',
        title: 'The classic knight fork',
        fen: 'r3k3/pp3ppp/8/3N4/8/8/PP3PPP/6K1 w - - 0 1',
        solution: ['d5c7'],
        prompt: 'Jump the knight to c7 to attack king and rook simultaneously.',
        explanation:
          'Nc7+ forks the e8-king and the a8-rook; once the king steps out of check, Nxa8 wins the rook.',
      },
      {
        id: 'fork-2',
        title: 'Knight family fork on king and queen',
        fen: '7k/6pp/3q4/6N1/8/8/5PPP/6K1 w - - 0 1',
        solution: ['g5f7', 'h8g8', 'f7d6'],
        prompt: 'Find the checking square that also attacks Black’s queen.',
        explanation:
          'Nf7+ forks the h8-king and d6-queen. After Kg8, Nxd6 captures the queen cleanly.',
      },
      {
        id: 'fork-3',
        title: 'The humble pawn fork',
        fen: '6k1/p4pp1/1r1n3p/8/2P5/4B1P1/5PKP/2R5 w - - 0 1',
        solution: ['c4c5'],
        prompt: 'Push a pawn to attack two Black pieces at the same time.',
        explanation:
          'Playing c5 forks the b6-rook and d6-knight. Neither can save both, so White wins material.',
      },
      {
        id: 'fork-4',
        title: 'Queen fork from the back rank',
        fen: 'r3k3/pp1p1p1p/8/8/7r/7P/PP4P1/2Q3K1 w - - 0 1',
        solution: ['c1e1', 'e8f8', 'e1h4'],
        prompt: 'Check the king and attack the loose rook on h4 in one move.',
        explanation:
          'Qe1+ forks the king on the open e-file and the undefended rook on h4 along the e1–h4 diagonal.',
      },
      {
        id: 'fork-5',
        title: 'Bishop fork on king and rook',
        fen: '8/5pkp/n5p1/8/8/4B3/1r3PPP/5RK1 w - - 0 1',
        solution: ['e3d4'],
        prompt: 'Swing your bishop onto the center to check the king and attack the b2-rook.',
        explanation:
          'Bd4+ forks the g7-king and the undefended rook on b2 along opposite diagonals.',
      },
    ],
  },
  {
    id: 'discovered-attacks',
    section: 'fundamental',
    title: 'Discovered Attacks',
    subtitle: 'Including discovered checks',
    concept:
      'Moving a piece out of the way uncovers an attack from a slider hiding behind it—turning a two-piece team into an unblockable threat.',
    lichessAngle: 'discoveredAttack',
    exercises: [
      {
        id: 'discovered-attacks-1',
        title: 'Discovered check wins the queen',
        fen: '1q2k3/p4ppp/8/4N3/8/8/5PPP/4R1K1 w - - 0 1',
        solution: ['e5c6', 'e8d7', 'c6b8'],
        prompt: 'Move the knight to attack the b8-queen while unleashing a rook check.',
        explanation:
          'Nc6+ discovers check from the e1-rook and attacks the b8-queen. Forced to move the king, Black loses the queen.',
      },
      {
        id: 'discovered-attacks-2',
        title: 'Bishop clears the d-file',
        fen: '3k4/5ppp/8/1q1B4/8/8/5PPP/3R2K1 w - - 0 1',
        solution: ['d5c6'],
        prompt: 'Move your bishop to attack Black’s queen while uncovering check from d1.',
        explanation:
          'Bc6+ discovers check from Rd1 onto the d8-king and simultaneously hits the b5-queen, which cannot capture or flee.',
      },
      {
        id: 'discovered-attacks-3',
        title: 'Grabbing a pawn with discovered check',
        fen: '1r4k1/5ppp/8/8/8/1B6/5PPP/1R4K1 w - - 0 1',
        solution: ['b3f7', 'g8f8', 'b1b8'],
        prompt: 'Your bishop blocks the b1-rook. Move it with check to win the b8-rook.',
        explanation:
          'Bxf7+ forces the king to deal with the check while Rb1 captures the undefended rook on b8.',
      },
      {
        id: 'discovered-attacks-4',
        title: 'Queen and knight discovered check',
        fen: '8/p3kppp/8/8/q3N3/8/PP2QPPP/4R1K1 w - - 0 1',
        solution: ['e4c5'],
        prompt: 'Hop the knight out of the e-file to check the king and attack Black’s queen.',
        explanation:
          'Nc5+ uncovers a check from Re1 onto the e7-king while hitting the queen on a4.',
      },
      {
        id: 'discovered-attacks-5',
        title: 'Discovered check against the rook',
        fen: '3k3r/5ppp/8/8/3B4/8/5PPP/3R2K1 w - - 0 1',
        solution: ['d4g7'],
        prompt: 'Capture on g7 with discovered check while hitting the corner rook.',
        explanation:
          'Bxg7+ discovers check from the d1-rook onto d8 and simultaneously attacks the rook on h8.',
      },
    ],
  },
  {
    id: 'double-check',
    section: 'fundamental',
    title: 'Double Check',
    subtitle: 'A very powerful tactic',
    concept:
      'When two pieces check the king simultaneously, neither capturing nor blocking can answer both checks—the king is forced to move.',
    lichessAngle: 'doubleCheck',
    exercises: [
      {
        id: 'double-check-1',
        title: 'Instant double-check mate',
        fen: '3rkb2/pp1p1ppp/3P4/8/4N3/8/PP3PPP/4R1K1 w - - 0 1',
        solution: ['e4f6'],
        prompt: 'Jump the knight so both the knight and the e1-rook deliver checkmate.',
        explanation:
          'Nf6# is a double checkmate: neither d7 nor Bf8 can capture on f6 because the e1-rook also checks the king.',
      },
      {
        id: 'double-check-2',
        title: 'Double check into smothered mate',
        fen: '2r3k1/2q2Npp/8/8/8/B7/Q4PPP/6K1 w - - 0 1',
        solution: ['f7h6', 'g8h8', 'a2g8', 'c8g8', 'h6f7'],
        prompt: 'Black threatens Qc1+! Launch a double check that forces the king into the corner.',
        explanation:
          'Nh6+ unleashes a double check with Qa2. After Kh8, Qg8+ Rxg8 forces the classic Nf7# smothered mate!',
      },
      {
        id: 'double-check-3',
        title: 'Double check wins the queen',
        fen: '3rkb2/pp3ppp/4N3/1q6/8/2B5/PP3PPP/4R1K1 w - - 0 1',
        solution: ['e6c7', 'e8d7', 'c7b5'],
        prompt: 'Deliver a double check that also hits Black’s queen on b5.',
        explanation:
          'Nc7+ gives double check from the knight and Re1—neither capture nor block is legal, and Kd7 drops Qxb5.',
      },
      {
        id: 'double-check-4',
        title: 'Bishop and rook double check',
        fen: '3rk3/1p3ppp/8/1r6/4B3/8/5PPP/4R1K1 w - - 0 1',
        solution: ['e4c6', 'e8f8', 'c6b5'],
        prompt: 'Move the bishop onto a checking square while uncovering the e1-rook.',
        explanation:
          'Bc6+ is a double check—b7xc6 is illegal because Re1 also checks e8. After Kf8, Bxb5 wins the rook.',
      },
      {
        id: 'double-check-5',
        title: 'Bishop and rook double-check mate',
        fen: '3rkb1r/pp1n2pp/8/8/4B3/8/PP3PPP/3QR1K1 w - - 0 1',
        solution: ['e4g6'],
        prompt: 'Deliver a double check with bishop and rook that leaves Black no escape.',
        explanation:
          'Bg6# is a double checkmate: neither Be7 nor Ne5 can interpose because two pieces check the king at once.',
      },
    ],
  },
  {
    id: 'overloaded-pieces',
    section: 'fundamental',
    title: 'Overloaded Pieces',
    subtitle: 'They have too much work',
    concept:
      'An overloaded defender has two vital duties at once; attacking or taking one leaves the other fatally exposed.',
    lichessAngle: 'deflection',
    exercises: [
      {
        id: 'overloaded-pieces-1',
        title: 'Overloaded queen on the back rank',
        fen: '3q2k1/pp3ppp/8/8/3r4/8/PP3PPP/3RR1K1 w - - 0 1',
        solution: ['d1d4'],
        prompt: 'Black’s queen guards both d4 and the e8 back rank. Exploit it.',
        explanation:
          'Rxd4 wins the rook outright—if Black recaptures with Qxd4, Re8# is checkmate.',
      },
      {
        id: 'overloaded-pieces-2',
        title: 'Rook overloaded on the d-file',
        fen: '3r2k1/pp3ppp/8/2n5/3b4/7P/PP3PP1/3RR1K1 w - - 0 1',
        solution: ['d1d4'],
        prompt: 'Take the d4-bishop—only Black’s d8-rook can recapture.',
        explanation:
          'Rxd4 wins the bishop because Rxd4 abandons the eighth rank and walks straight into Re8#.',
      },
      {
        id: 'overloaded-pieces-3',
        title: 'An overloaded pawn',
        fen: '5rk1/pp3p2/4n1qp/8/8/3Q4/PP3PPP/4R1K1 w - - 0 1',
        solution: ['d3g6', 'f7g6', 'e1e6'],
        prompt: 'The f7-pawn is guarding both g6 and e6. Force it to abandon one.',
        explanation:
          'Qxg6 forces fxg6, removing the pawn’s protection of e6 so Rxe6 wins a free knight.',
      },
      {
        id: 'overloaded-pieces-4',
        title: 'Queen cannot defend knight and e8',
        fen: '1b4k1/pp3ppp/2q5/8/4n3/5Q1P/PP3PP1/4R1K1 w - - 0 1',
        solution: ['f3e4'],
        prompt: 'Capture the e4-knight while Black’s queen is tied down to defending e8.',
        explanation:
          'Qxe4! If Black recaptures with Qxe4, Rxe4 leaves White ahead with Re8# back-rank pressure intact.',
      },
      {
        id: 'overloaded-pieces-5',
        title: 'Queen guarding two pieces and mate',
        fen: '3q2k1/pp3ppp/5n2/3b4/8/2N5/PP3PPP/3QR1K1 w - - 0 1',
        solution: ['c3d5'],
        prompt: 'Black’s queen must protect d5, f6, and e8 all at once. Strike on d5.',
        explanation:
          'Nxd5! Neither the f6-knight nor the d8-queen can hold d5 without dropping the e8 back rank to Re8#.',
      },
    ],
  },
  {
    id: 'zwischenzug',
    section: 'fundamental',
    title: 'Zwischenzug',
    subtitle: 'In-between moves',
    concept:
      'Before making an expected recapture, insert a stronger forcing move—such as a check or mate threat—that wins material.',
    lichessAngle: 'intermezzo',
    exercises: [
      {
        id: 'zwischenzug-1',
        title: 'In-between capture wins the back rank',
        fen: '3r2k1/pp1q1ppp/8/8/8/2b5/PP1R1PPP/3QR1K1 w - - 0 1',
        solution: ['d2d7'],
        prompt: 'Black just took on c3 attacking your rook. Ignore c3 and find a sharper move.',
        explanation:
          'Instead of recapturing bxc3 (which loses to Qxd2), Rxd7 wins Black’s queen—since Rxd7 runs into Re8#.',
      },
      {
        id: 'zwischenzug-2',
        title: 'Intermediate queen trade wins a rook',
        fen: '3r1rk1/pp3ppp/2q5/8/8/2b5/PP1Q1PPP/2RR2K1 w - - 0 1',
        solution: ['d2d8'],
        prompt: 'Recapturing on c3 drops the rook. Insert a stronger capture on d8 first.',
        explanation:
          'Qxd8! After Rxd8, Rxd8+ forces Qe8 3. Rxe8#, or Black loses a whole rook cleanly.',
      },
      {
        id: 'zwischenzug-3',
        title: 'In-between rook check before recapturing',
        fen: '3rk2r/pp3ppp/8/2q5/8/2b5/PPQ2PPP/3R1RK1 w - - 0 1',
        solution: ['f1e1'],
        prompt: 'Recapturing on c3 leaves the game even. Slip in a forcing check on the e-file first.',
        explanation:
          'Re1+! Black cannot both save the king and protect the c5-queen/c3-bishop—Bxe1 drops the queen to Qxc5.',
      },
      {
        id: 'zwischenzug-4',
        title: 'In-between check saves the queen and wins material',
        fen: '3r2k1/pp3ppp/8/2b5/8/2n5/PP2QPPP/3R2K1 w - - 0 1',
        solution: ['d1d8', 'c5f8', 'b2c3'],
        prompt: 'Black just captured on c3 forking d1 and e2. Strike on d8 first.',
        explanation:
          'Rxd8+ forces Bf8, after which bxc3 wins material cleanly instead of losing the queen.',
      },
      {
        id: 'zwischenzug-5',
        title: 'In-between queen check on f7',
        fen: '4r1k1/pp3ppp/2q5/8/2B5/2n2Q2/PP3PPP/3R2K1 w - - 0 1',
        solution: ['f3f7', 'g8h8', 'b2c3'],
        prompt: 'Skip bxc3 (which hangs Qxc4) and insert a check on f7 first!',
        explanation:
          'Qxf7+! After Kh8, bxc3 wins the knight cleanly while keeping White up a bishop and pawn.',
      },
    ],
  },
  {
    id: 'x-ray',
    section: 'fundamental',
    title: 'X-Ray',
    subtitle: 'Attacking through an enemy piece',
    concept:
      'A long-range piece can attack or defend a critical square right through an opposing piece standing in between.',
    lichessAngle: 'xRayAttack',
    exercises: [
      {
        id: 'x-ray-1',
        title: 'Rook X-ray through an enemy rook',
        fen: '4q1k1/pp1Q1ppp/4r3/8/8/8/PP3PPP/4R1K1 w - - 0 1',
        solution: ['d7e8', 'e6e8', 'e1e8'],
        prompt: 'Your e1-rook looks blocked by Re6, yet it still backs up e8.',
        explanation:
          'Qxe8+ forces Rxe8, clearing the e-file so Re1 delivers Rxe8# right through where Black’s rook stood.',
      },
      {
        id: 'x-ray-2',
        title: 'Back-rank X-ray along the eighth rank',
        fen: 'R1r1q1k1/5ppp/8/1Q6/8/8/5PPP/6K1 w - - 0 1',
        solution: ['b5e8', 'c8e8', 'a8e8'],
        prompt: 'White’s a8-rook X-rays e8 through the c8-rook. Spring the mate.',
        explanation:
          'Qxe8+ pulls Black’s rook away from c8 with Rxe8, allowing Rxe8#.',
      },
      {
        id: 'x-ray-3',
        title: 'Bishop X-ray along the diagonal',
        fen: '4q1k1/1p2Qppp/2b5/8/B7/8/5PPP/6K1 w - - 0 1',
        solution: ['e7e8', 'c6e8', 'a4e8'],
        prompt: 'Capturing on c6 hangs your queen, but your bishop X-rays e8.',
        explanation:
          'Qxe8+ forces Bxe8, after which Bxe8 emerges a full bishop ahead because Ba4 defended e8 through Bc6.',
      },
      {
        id: 'x-ray-4',
        title: 'Double X-ray clearance',
        fen: '2r3k1/p1Q2ppp/1p6/1rq5/8/8/PP3PPP/2R1R1K1 w - - 0 1',
        solution: ['c7c8'],
        prompt: 'Break through on c8 by trusting the X-ray support behind Black’s queen.',
        explanation:
          'Qxc8! If Qxc8, Re8+ Qxe8 leads to Rxc8#, while declining drops the c8-rook.',
      },
      {
        id: 'x-ray-5',
        title: 'X-ray defense on the d-file',
        fen: '3r2k1/1ppQ1ppp/3q4/8/8/2P5/5PPP/3R2K1 w - - 0 1',
        solution: ['d7d8'],
        prompt: 'Trading on d6 gains nothing, but Rd1 supports d8 through Black’s queen.',
        explanation:
          'Qxd8+ forces Qxd8 (for Rxd8#) or Qf8, winning at least a full rook.',
      },
    ],
  },
];

import type { TacticTopic } from './types';

export const ADVANCED_TOPICS: TacticTopic[] = [
  {
    id: 'zugzwang',
    section: 'advanced',
    title: 'Zugzwang',
    subtitle: 'Being forced to move',
    concept:
      'In Zugzwang, every legal move damages the opponent’s position—if they could simply pass their turn, they would survive, yet they must move.',
    lichessAngle: 'zugzwang',
    exercises: [
      {
        id: 'zugzwang-1',
        title: 'Rook tempo traps the edge king',
        fen: '8/8/8/8/7p/5K1k/6R1/8 w - - 0 1',
        solution: ['g2g4'],
        prompt: 'Advance the rook to force Black’s king into a fatal Zugzwang.',
        explanation:
          'Rg4! Black is forced to step into Kh2 and Rxh4, walking into an unavoidable mating net.',
      },
      {
        id: 'zugzwang-2',
        title: 'Cornering the king with a waiting move',
        fen: 'k7/1p6/8/2K5/8/8/1R6/8 w - - 0 1',
        solution: ['c5b6'],
        prompt: 'Advance the king to put Black in Zugzwang.',
        explanation:
          'Kb6 takes away a7 and forces Kb8, after which Rc2 drives toward Rc8#.',
      },
      {
        id: 'zugzwang-3',
        title: 'Rook waiting move traps the edge king',
        fen: '7k/8/5K2/7p/8/8/6R1/8 w - - 0 1',
        solution: ['g2h2'],
        prompt: 'Put Black’s king in Zugzwang along the h-file so the h-pawn falls or mate follows.',
        explanation:
          'Rh2 forces Kg8 Rxh5 (or forces a mating net right in the corner).',
      },
      {
        id: 'zugzwang-4',
        title: 'Cornering the king with Kf7',
        fen: '7k/5p2/5K2/6P1/8/8/8/8 w - - 0 1',
        solution: ['f6f7'],
        prompt: 'Step beside the pawn to put Black’s king in Zugzwang.',
        explanation:
          'Kf7 forces Kh7, letting White drive g6+ and promote cleanly. Any other move only draws.',
      },
      {
        id: 'zugzwang-5',
        title: 'Avoiding stalemate with a corner Zugzwang',
        fen: '8/8/8/8/8/1K6/1P6/k7 w - - 0 1',
        solution: ['b3c3'],
        prompt: 'Kc2 would be stalemate! Find the king step that forces Black’s king onto a2.',
        explanation:
          'Kc3! Black has no move except Ka2, allowing Kc2 and clean promotion of the b-pawn.',
      },
    ],
  },
  {
    id: 'interference',
    section: 'advanced',
    title: 'Interference',
    subtitle: 'Interpose a piece to great effect',
    concept:
      'Interference jams a piece onto the intersection of two enemy defensive lines, severing communication between defenders.',
    lichessAngle: 'interference',
    exercises: [
      {
        id: 'interference-1',
        title: 'The Novotny knight on d7',
        fen: '7k/r6p/8/4NbQ1/8/8/1B3PPP/2Q3K1 w - - 0 1',
        solution: ['e5d7'],
        prompt: 'Ra7 defends g7 and Bf5 defends c8. Drop your knight onto their crossing square.',
        explanation:
          'Nd7!! cuts both lines at once: Bxd7 blocks the rook and allows Qxg7#, while Rxd7 blocks the bishop and allows Qc8+ Rd8 Qxd8#.',
      },
      {
        id: 'interference-2',
        title: 'Novotny pawn push to d7',
        fen: '7k/r5pp/3P4/5b2/8/6Q1/1B3PPP/2R3K1 w - - 0 1',
        solution: ['d6d7'],
        prompt: 'Push the d-pawn right onto the square where Black’s bishop and rook paths cross.',
        explanation:
          'd7! Bxd7 blocks Ra7 so Qxg7# is mate, whereas Rxd7 blocks Bf5 and allows Rc8+ Rd8 Rxd8#.',
      },
      {
        id: 'interference-3',
        title: 'Bishop Novotny on d7',
        fen: '7k/r5pp/3p4/3P1b2/B7/6Q1/1B3PPP/2R3K1 w - - 0 1',
        solution: ['a4d7'],
        prompt: 'Place your bishop where Ra7’s rank and Bf5’s diagonal cross on d7.',
        explanation:
          'Bd7!! Taking with the bishop blocks Ra7 and allows Qxg7#, while taking with the rook blocks Bf5 and leads to Rc8+ Rd8 Qg7#.',
      },
      {
        id: 'interference-4',
        title: 'Black bishop interference on d2',
        fen: '2r3k1/1b3ppp/6q1/b7/3p1B2/3P4/R5PP/7K b - - 0 1',
        solution: ['a5d2'],
        prompt: 'As Black, interpose your bishop on d2 to cut off both Ra2 and Bf4.',
        explanation:
          'Bd2!! Bxd2 blocks Ra2 so Qxg2# lands, while Rxd2 blocks Bf4 and allows Rc1+ and mate.',
      },
      {
        id: 'interference-5',
        title: 'Queenside bishop Novotny on e7',
        fen: 'k7/pp5r/4p3/2b1P3/7B/1Q6/PPP3B1/1K3R2 w - - 0 1',
        solution: ['h4e7'],
        prompt: 'Drop your bishop onto e7 to sever Rh7’s rank and Bc5’s diagonal at once.',
        explanation:
          'Be7!! Rxe7 blocks Bc5 and allows Rf8+ Re8 Qxb7#, while Bxe7 walks into Qxb7#.',
      },
    ],
  },
  {
    id: 'greek-gift',
    section: 'advanced',
    title: 'Greek Gift',
    subtitle: 'Study the greek gift sacrifice',
    concept:
      'The Greek Gift sacrifices a bishop on h7 (or h2 for Black) with check against a castled king, followed by Ng5+ and Qh5 to launch a decisive mating attack.',
    lichessAngle: 'kingsideAttack',
    exercises: [
      {
        id: 'greek-gift-1',
        title: 'Classic French Greek Gift',
        fen: 'r2q1rk1/pb1n1ppp/1pn1p3/2bpP3/3P4/P1PB1N2/2P2PPP/R1BQR1K1 w - - 0 1',
        solution: ['d3h7'],
        prompt: 'Black lacks an f6-defender and e5 controls f6. Launch the Greek Gift sacrifice on h7!',
        explanation:
          'Bxh7+! Accepting Kxh7 runs into Ng5+ and Qh5, while declining with Kh8 leaves White a clean pawn up with a raging kingside attack.',
      },
      {
        id: 'greek-gift-2',
        title: 'Greek Gift with Ng5+ follow-up',
        fen: 'r1bq1rk1/pp1n1ppp/1pn1p3/3pP3/3P4/P1PB1N2/2P2PPP/R1BQR1K1 w - - 0 1',
        solution: ['d3h7', 'g8h7', 'f3g5'],
        prompt: 'Black’s kingside has no f6-knight defending h7. Sacrifice the bishop and bring the knight!',
        explanation:
          'Bxh7+ Kxh7 Ng5+ strips open the kingside and prepares Qh5 for a decisive mating attack.',
      },
      {
        id: 'greek-gift-3',
        title: 'Queen enters the attack after Ng5+',
        fen: 'r1bq1rk1/pp1n1pp1/1pn1p3/2bpP1N1/3P4/P1P5/2P2PPP/R1BQR1K1 w - - 0 1',
        solution: ['d1h5'],
        prompt: 'Bring the queen to h5 to hammer h7 and f7!',
        explanation:
          'Qh5 threatens Qxf7+ and Qh7# decisively, forcing Black to give up material.',
      },
      {
        id: 'greek-gift-4',
        title: 'Greek Gift after queenside development',
        fen: 'r2q1rk1/pb1n1ppp/1pn1p3/2bpP3/3P4/2PB1N2/PP3PPP/R1BQR1K1 w - - 0 1',
        solution: ['d3h7'],
        prompt: 'Black’s pieces are clustered on the queenside—strike on h7 right away!',
        explanation:
          'Bxh7+! Whether Black plays Kxh7 (Ng5+) or retreats Kh8, White breaks open the kingside decisively.',
      },
      {
        id: 'greek-gift-5',
        title: 'Black executes the mirror Greek Gift on h2',
        fen: 'r1bq1rk1/ppp2ppp/2nb1n2/3p4/3Pp3/1NP5/PPBN1PPP/R1BQR1K1 b - - 0 1',
        solution: ['d6h2', 'g1h2', 'f6g4'],
        prompt: 'Mirror the Greek Gift as Black against White’s castled king.',
        explanation:
          'Bxh2+ Kxh2 Ng4+ mirrors the classic sacrifice from Black’s side with Qh4 to follow.',
      },
    ],
  },
  {
    id: 'deflection',
    section: 'advanced',
    title: 'Deflection',
    subtitle: 'Distracting a defender',
    concept:
      'Deflection forces an opponent’s key defender away from its duty by attacking or sacrificing on a square it is forced to answer.',
    lichessAngle: 'deflection',
    exercises: [
      {
        id: 'deflection-1',
        title: 'Deflecting the queen off the back rank',
        fen: '3r2k1/pbq2ppp/8/8/8/2Q4P/PP3PP1/3R2K1 w - - 0 1',
        solution: ['c3c7'],
        prompt: 'Black’s queen guards d8. Pull it away from the back rank!',
        explanation:
          'Qxc7! If Black recaptures with Qxc7, Rxd8# is checkmate; otherwise White wins the queen.',
      },
      {
        id: 'deflection-2',
        title: 'Queen check deflects the c6–c5 defense',
        fen: '6k1/5ppp/2q5/2r5/8/1Q6/5PPP/2R3K1 w - - 0 1',
        solution: ['b3b8'],
        prompt: 'Either Qc6 or Rc5 must abandon c5 to answer a back-rank check!',
        explanation:
          'Qb8+ forces Qc8 or Rc8, leading to Qxc8+ Rxc8 Rxc8# checkmate.',
      },
      {
        id: 'deflection-3',
        title: 'Queen sacrifice deflects the rook from e8',
        fen: '1r4k1/1p3ppp/p7/8/8/8/PP2QPPP/4R1K1 w - - 0 1',
        solution: ['e2e8', 'b8e8', 'e1e8'],
        prompt: 'Rb8 is the only defender of e8. Pull it off the b-file.',
        explanation:
          'Qe8+ forces Rxe8, leaving Black’s rook unable to stop Rxe8#.',
      },
      {
        id: 'deflection-4',
        title: 'Bishop deflection breaks e8',
        fen: '4r1k1/pp1q1ppp/2n5/8/2B5/1Q6/PP3PPP/4R1K1 w - - 0 1',
        solution: ['c4f7'],
        prompt: 'Qd7 protects Re8. Deflect it or crack open f7 with check!',
        explanation:
          'Bxf7+! If Black recaptures Qxf7, Qxf7+ Kxf7 Rxe8 wins a full rook.',
      },
      {
        id: 'deflection-5',
        title: 'Rook sacrifice deflects the back-rank guard',
        fen: '3r2k1/pp1q1ppp/r7/8/8/1Q5P/PP3PP1/3RR1K1 w - - 0 1',
        solution: ['d1d7'],
        prompt: 'Take on d7—if Rd8 recaptures, the back rank collapses!',
        explanation:
          'Rxd7! After Rxd7, Re8# is checkmate because Rd8 abandoned the back rank.',
      },
    ],
  },
  {
    id: 'attraction',
    section: 'advanced',
    title: 'Attraction',
    subtitle: 'Lure a piece to a bad square',
    concept:
      'Attraction uses a sacrifice to pull an enemy piece (often the king or queen) onto an exposed square where a fork, skewer, or mate awaits.',
    lichessAngle: 'attraction',
    exercises: [
      {
        id: 'attraction-1',
        title: 'Lure the king to h8 for a knight fork',
        fen: '6k1/5pp1/3q4/6N1/8/8/5PP1/6KR w - - 0 1',
        solution: ['h1h8', 'g8h8', 'g5f7'],
        prompt: 'Sacrifice the rook in the corner to drag Black’s king onto a forkable square.',
        explanation:
          'Rh8+! Forced to play Kxh8, the king steps right into Nxf7+ forking Kh8 and Qd6.',
      },
      {
        id: 'attraction-2',
        title: 'Rook sacrifice lures Kf8 into a knight fork',
        fen: '2b2k2/5p1p/2q5/5N2/8/2B5/5P1K/6R1 w - - 0 1',
        solution: ['g1g8', 'f8g8', 'f5e7', 'g8f8', 'e7c6'],
        prompt: 'Sacrifice the rook on g8 to drag the king into a fork.',
        explanation:
          'Rg8+! Forced to take with Kxg8, Black’s king steps straight into Ne7+, forking king and c6-queen.',
      },
      {
        id: 'attraction-3',
        title: 'Rook sacrifice lures the queen onto c8',
        fen: '3q2k1/5ppp/8/3N4/8/8/5PPP/2R3K1 w - - 0 1',
        solution: ['c1c8', 'd8c8', 'd5e7', 'g8f8', 'e7c8'],
        prompt: 'Pull Black’s queen onto a square your knight can fork with the king.',
        explanation:
          'Rc8! Forced to capture Qxc8, Black’s queen falls immediately to Ne7+.',
      },
      {
        id: 'attraction-4',
        title: 'Queen sacrifice attracts the king onto g8',
        fen: '5kr1/5p1p/2q5/5N2/8/8/5P1K/6Q1 w - - 0 1',
        solution: ['g1g8', 'f8g8', 'f5e7'],
        prompt: 'Smash through g8 with the queen to lure Black’s king into a royal knight fork.',
        explanation:
          'Qxg8+! Forced to capture Kxg8, Black immediately walks into Ne7+ forking Kg8 and Qc6.',
      },
      {
        id: 'attraction-5',
        title: 'Attract the king onto g8 for a knight fork',
        fen: '5k2/5p1p/2q5/5N2/8/8/5P1K/6R1 w - - 0 1',
        solution: ['g1g8', 'f8g8', 'f5e7'],
        prompt: 'Give up the rook on g8 to drag Kf8 into a knight fork.',
        explanation:
          'Rg8+! Kxg8 is the only legal reply, walking directly into Ne7+ forking king and queen.',
      },
    ],
  },
  {
    id: 'under-promotion',
    section: 'advanced',
    title: 'Under promotion',
    subtitle: 'Promote - but not to a queen!',
    concept:
      'Sometimes promoting to a knight, rook, or bishop is the only winning move—either delivering an immediate knight fork/check or avoiding stalemate.',
    lichessAngle: 'underPromotion',
    exercises: [
      {
        id: 'under-promotion-1',
        title: 'Knight promotion forks the queen',
        fen: '8/4P1k1/3q4/8/8/8/5PPP/6K1 w - - 0 1',
        solution: ['e7e8n', 'g7f8', 'e8d6'],
        prompt: 'Queening gets captured on e8—promote to a piece that checks and forks!',
        explanation:
          'e8=N+! Underpromoting to a knight gives check and forks the d6-queen, winning it on the next move.',
      },
      {
        id: 'under-promotion-2',
        title: 'The Saavedra rook underpromotion',
        fen: '8/2P5/8/8/3r4/8/2K5/k7 w - - 0 1',
        solution: ['c7c8r'],
        prompt: 'Promoting to a queen runs into Rc4+ Qxc4 stalemate! What should you promote to?',
        explanation:
          'c8=R! Unlike a queen, a rook prevents Rc4+ Qxc4 from being stalemate (leaving a2 open), while threatening Ra8#.',
      },
      {
        id: 'under-promotion-3',
        title: 'Capture and promote to a knight—or get mated!',
        fen: '5r2/3qP3/6k1/8/8/8/5PPP/6K1 w - - 0 1',
        solution: ['e7f8n', 'g6f7', 'f8d7'],
        prompt: 'Promoting to a queen allows Qd1#! Find the checking underpromotion.',
        explanation:
          'exf8=N+! The knight promotion checks on g6 and forks Black’s queen on d7.',
      },
      {
        id: 'under-promotion-4',
        title: 'Avoid Qb1# by underpromoting on d8',
        fen: '3r4/1q2P3/4k3/8/8/8/5PPP/6K1 w - - 0 1',
        solution: ['e7d8n', 'e6d6', 'd8b7'],
        prompt: 'exd8=Q runs straight into Qb1+. Capture with a knight instead!',
        explanation:
          'exd8=N+ checks the e6-king and forks the b7-queen cleanly.',
      },
      {
        id: 'under-promotion-5',
        title: 'Knight promotion avoids Qe1# and forks',
        fen: '8/2P1q3/1k6/8/8/8/5PPP/6K1 w - - 0 1',
        solution: ['c7c8n', 'b6b7', 'c8e7'],
        prompt: 'c8=Q fails to Qe1#! Promote to a knight with check.',
        explanation:
          'c8=N+ checks Black’s king on b6 and captures the e7-queen next move.',
      },
    ],
  },
  {
    id: 'desperado',
    section: 'advanced',
    title: 'Desperado',
    subtitle: 'A piece is lost, but it can still help',
    concept:
      'When a piece is doomed to fall anyway, a desperado sells its life for the highest possible price before disappearing.',
    lichessAngle: 'sacrifice',
    exercises: [
      {
        id: 'desperado-1',
        title: 'Desperado knight grabs a bishop with check',
        fen: '3r2k1/pp2bppp/2N5/8/5B2/2n4P/PP3PP1/2R3K1 w - - 0 1',
        solution: ['c6e7', 'g8f8', 'c1c3'],
        prompt: 'Both knights are attacked. Use your doomed c6-knight to grab material with check first.',
        explanation:
          'Nxe7+! Instead of trading evenly with Rxc3, the desperado knight takes a bishop with check before White captures on c3.',
      },
      {
        id: 'desperado-2',
        title: 'Stalemate desperado saves a lost game',
        fen: '5rk1/5pp1/8/2q5/8/7p/3r3P/6RK w - - 0 1',
        solution: ['g1g7', 'g8h8', 'g7g8'],
        prompt: 'Down a queen with your king nearly boxed in, unleash the desperado rook!',
        explanation:
          'Rxg7+ Kh8 Rg8+! Capturing on g8 leaves White’s king in stalemate—a classic desperado rescue.',
      },
      {
        id: 'desperado-3',
        title: 'Desperado rook grabs a bishop before trading knights',
        fen: '4r1k1/pp2bppp/4R3/8/8/2n4P/PP3PK1/1NR5 w - - 0 1',
        solution: ['e6e7', 'e8e7', 'b1c3'],
        prompt: 'Your e6-rook is attacked by f7 and Re8. Grab what you can before taking on c3!',
        explanation:
          'Rxe7! Winning the e7-bishop first before recapturing on c3 puts White a full knight ahead.',
      },
      {
        id: 'desperado-4',
        title: 'Rook desperado trades with check before capturing',
        fen: '4r1k1/pp3ppp/2b5/8/8/2n4P/PP3PP1/2R1R1K1 w - - 0 1',
        solution: ['e1e8', 'c6e8', 'c1c3'],
        prompt: 'Check the e-file first so your rook cashes in before the c3-knight falls.',
        explanation:
          'Rxe8+ forces Bxe8, leaving c3 undefended for Rxc3.',
      },
      {
        id: 'desperado-5',
        title: 'Desperado knight grabs the bishop before falling',
        fen: '4r1k1/p4ppp/1p2b3/2N5/1n6/7P/PP3PK1/1RR1B3 w - - 0 1',
        solution: ['c5e6'],
        prompt: 'Your c5-knight is under attack. Cash it in for the e6-bishop before Black reacts!',
        explanation:
          'Nxe6! Capturing on e6 wins material outright before Black can rescue the kingside.',
      },
    ],
  },
  {
    id: 'counter-check',
    section: 'advanced',
    title: 'Counter Check',
    subtitle: 'Respond to a check with a check',
    concept:
      'Instead of passively retreating when your king is checked, block or step out in a way that puts the enemy king in check—flipping the initiative.',
    lichessAngle: 'defensiveMove',
    exercises: [
      {
        id: 'counter-check-1',
        title: 'Queen interposition with counter-check',
        fen: '7k/pp3p1p/1q6/8/8/2P5/PP1Q2PP/2R3K1 w - - 0 1',
        solution: ['d2d4'],
        prompt: 'Qb6+ checks your king. Block the diagonal with a counter-check!',
        explanation:
          'Qd4+ stops the check and immediately checks h8 along the open long diagonal, guarded by c3.',
      },
      {
        id: 'counter-check-2',
        title: 'Pawn fork counter-check',
        fen: '8/8/8/q1k5/8/8/1PN5/2R1KB2 w - - 0 1',
        solution: ['b2b4', 'a5b4', 'c2b4'],
        prompt: 'Answer Qa5+ with a pawn push that checks and forks!',
        explanation:
          'b4+ blocks the check, counter-checks Black’s king on c5, and attacks the queen at the same time.',
      },
      {
        id: 'counter-check-3',
        title: 'Discovered counter-check with the king',
        fen: '3rk3/pp1p1ppp/8/7q/8/8/PP2KPPP/3BR3 w - - 0 1',
        solution: ['e2f1'],
        prompt: 'Move your king out of Qh5+ so the rook checks e8 and the bishop hits h5!',
        explanation:
          'Kf1+! Stepping out of check uncovers a rook check from Re1 onto e8 AND reveals Bd1’s attack on Qh5.',
      },
      {
        id: 'counter-check-4',
        title: 'Bishop block with counter-check',
        fen: '6k1/6p1/q7/8/8/2n5/5Q2/KB1R4 w - - 0 1',
        solution: ['b1a2', 'a6a2', 'f2a2'],
        prompt: 'Qa6+ checks your cornered king. Interpose the bishop with a counter-check!',
        explanation:
          'Ba2+ blocks Qa6+ and checks Kg8! Since Qf2 guards a2, Qxa2+ drops the queen with check.',
      },
      {
        id: 'counter-check-5',
        title: 'Rook interposition with counter-check',
        fen: '3rkr2/3p1ppp/1q6/8/8/3R4/PPNN2PP/RB4K1 w - - 0 1',
        solution: ['d3e3'],
        prompt: 'Qb6+ checks your king. Interpose on e3 to check Ke8!',
        explanation:
          'Re3+ blocks Qb6+ and counter-checks Ke8, forcing Black to give up the queen on e3 or e6.',
      },
    ],
  },
  {
    id: 'undermining',
    section: 'advanced',
    title: 'Undermining',
    subtitle: 'Remove the defending piece',
    concept:
      'Undermining directly captures the defender holding a critical piece or square together, causing the remaining defenses to collapse.',
    lichessAngle: 'capturingDefender',
    exercises: [
      {
        id: 'undermining-1',
        title: 'Remove the knight guarding d5',
        fen: '2r3k1/pp3ppp/5n2/3b2B1/8/7P/PP3PPK/1N1R4 w - - 0 1',
        solution: ['g5f6'],
        prompt: 'Black’s d5-bishop relies on Nf6. Capture that defender first.',
        explanation:
          'Bxf6! Eliminating the f6-knight undermines the d5-bishop, leaving Black unable to hold it against Rd1.',
      },
      {
        id: 'undermining-2',
        title: 'Capture the knight defending d4',
        fen: '2r3k1/pp3ppp/2n5/1B6/3b4/7P/PP3PP1/3RNK2 w - - 0 1',
        solution: ['b5c6'],
        prompt: 'Take out the c6-knight so the bishop on d4 loses its guard.',
        explanation:
          'Bxc6! Removing the knight leaves Bd4 hanging to Rd1.',
      },
      {
        id: 'undermining-3',
        title: 'Undermining the back rank',
        fen: '2rr2k1/pp3ppp/8/8/8/1Q6/PP3PPP/2R1R1K1 w - - 0 1',
        solution: ['c1c8', 'd8c8', 'e1e8'],
        prompt: 'Remove one rook to overload and break the back rank.',
        explanation:
          'Rxc8 removes a key back-rank defender, leading to Re8+ and mate.',
      },
      {
        id: 'undermining-4',
        title: 'Eliminate the knight guarding h7',
        fen: '4r1k1/pp2bppp/2q2n2/8/8/3Q4/PB3PPP/1B2R1K1 w - - 0 1',
        solution: ['b2f6'],
        prompt: 'Nf6 guards h7 against Qxh7#. Remove that defender!',
        explanation:
          'Bxf6! Taking with Bxf6 walks into Qxh7#, while g6 drops the e7-bishop.',
      },
      {
        id: 'undermining-5',
        title: 'Remove the knight guarding d5',
        fen: '3r2k1/pp3ppp/5n2/3n2B1/8/2N5/PP3PPP/3R2K1 w - - 0 1',
        solution: ['g5f6', 'g7f6', 'd1d5'],
        prompt: 'Nf6 helps protect the d5-knight. Eliminate that defender first!',
        explanation:
          'Bxf6! After gxf6, Black loses the d5-knight to Rxd5 (or Nxd5).',
      },
    ],
  },
  {
    id: 'clearance',
    section: 'advanced',
    title: 'Clearance',
    subtitle: 'Get out of the way!',
    concept:
      'Clearance moves or sacrifices one of your own pieces off a crucial square, rank, file, or diagonal so another piece can step in decisively.',
    lichessAngle: 'clearance',
    exercises: [
      {
        id: 'clearance-1',
        title: 'Rook vacates h7 for the queen',
        fen: 'r2q1rk1/pp3ppR/8/6N1/8/3Q4/PPP2PPP/6K1 w - - 0 1',
        solution: ['h7h8', 'g8h8', 'd3h7'],
        prompt: 'Your rook on h7 stands in your queen’s way. Clear h7 with check!',
        explanation:
          'Rh8+! After Kxh8, h7 is clear for Qh7#, guarded by the g5-knight.',
      },
      {
        id: 'clearance-2',
        title: 'Rook clears a8 so the pawn promotes',
        fen: 'R4rk1/P4ppp/1q6/8/8/2N5/5PPP/6K1 w - - 0 1',
        solution: ['a8f8', 'g8f8', 'a7a8q'],
        prompt: 'Your a8-rook blocks promotion while Qb6 watches b8. Clear a8 with check!',
        explanation:
          'Rxf8+! Kxf8 clears the promotion square so a8=Q+ wins a full knight ahead.',
      },
      {
        id: 'clearance-3',
        title: 'Knight clears the e-file with check',
        fen: 'r1b1r1k1/pp3ppp/2q5/8/4N3/5P2/PP2Q1PP/R3R1K1 w - - 0 1',
        solution: ['e4f6'],
        prompt: 'Your e4-knight blocks Qe2 and Re1 on the e-file. Vacate e4 with check!',
        explanation:
          'Nf6+! Clearing the e-file unleashes Qe2 and Re1 against e8, winning a full rook.',
      },
      {
        id: 'clearance-4',
        title: 'Knight clears the long diagonal with check',
        fen: '3r1rk1/pp3p1p/2q3p1/8/4N3/8/PB3PPP/Q4RK1 w - - 0 1',
        solution: ['e4f6'],
        prompt: 'Ne4 stands between Bb2 and Qa1 along the long diagonal. Clear e4 with check!',
        explanation:
          'Nf6+! Moving the knight clears Bb2 and Qa1 onto the h8-diagonal—even Qxf6 drops to Bxf6.',
      },
      {
        id: 'clearance-5',
        title: 'Knight vacates d5 to open the d-file',
        fen: '2r2rk1/1p3p1p/p2q2p1/3N4/3Q4/8/1P3PPP/3R2K1 w - - 0 1',
        solution: ['d5f6'],
        prompt: 'Your knight on d5 blocks the d-file battery of Qd4 and Rd1. Clear it with tempo!',
        explanation:
          'Nf6+ opens Rd1 and Qd4 down the d-file toward d6; Qxf6 drops the queen to Qxf6.',
      },
    ],
  },
];

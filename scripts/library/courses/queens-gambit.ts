import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  id: 'course_queens_gambit',
  title: "Queen's Gambit",
  color: 'white',
  root: ['d4', 'd5', 'c4'],
  description:
    'Offer the c-pawn to win the centre. Covers the Declined, the Slav and the Accepted the way masters play them.',
  summary:
    'Against the QGD you develop with Nc3, Nf3 and Bg5 or Bf4 and know the minority attack in the Carlsbad structure. Against the Slav you keep the c-pawn tension with Nf3 and Nc3. Against the Accepted you regain the pawn with e3 and Bxc4 or take the centre with e4.',
  params: { minReach: 0.003, minMoveGames: 15, minGames: 40, maxPly: 26, chapterPly: 14, minChapterLines: 5 },
  choices: {
    'd4 d5 c4 e6': 'Nc3',
    'd4 d5 c4 c6': 'Nf3',
  },
  ideas: {
    'd4 d5 c4':
      'The Queen\'s Gambit. c4 attacks d5 from the side: if Black takes, White gets e4 and the centre; if Black holds d5, the c-pawn exerts lasting pressure on it.',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4':
      'Against the Slav\'s ...dxc4, a4 stops ...b5, which would hold the pawn. White regains c4 with e3 and Bxc4 and has a small, lasting space edge.',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4':
      'The Czech Slav main line. Black\'s light-squared bishop is outside the pawn chain, so White plays for e4 (prepared by O-O, Qe2 or Nh4) to gain space in the centre.',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5':
      'Against the Semi-Slav, Bg5 invites the sharpest lines: the Botvinnik (...dxc4 and ...b5) and the Moscow / Anti-Moscow (...h6). White gives a pawn for development and a kingside initiative.',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 h6 Bh4':
      'The Anti-Moscow Gambit. After ...dxc4 e4 g5 Bg3 b5, White has given a pawn for a strong centre and pressure on Black\'s loosened kingside.',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 a6 c5':
      'Against the Chebanenko (...a6), c5 locks the queenside and takes away ...b5 ideas with tempo. White then fights for e4 and plays on the kingside, while Black aims for ...e5.',
    'd4 d5 c4 e6 Nc3':
      'Against the Queen\'s Gambit Declined White develops with Nc3 and Nf3 and keeps the pin Bg5 or the active Bf4 in reserve.',
    'd4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 O-O e3':
      'The 5.Bf4 system. The bishop stays active outside the pawn chain; White often plays c5 to gain space on the queenside if Black plays ...c5 or ...Nbd7 slowly.',
    'd4 d5 c4 e6 Nc3 c6 e3':
      'Against the Semi-Slav move order, e3 is the solid choice: after ...Nf6 Nf3 Nbd7 Qc2 White keeps e4 under control and develops calmly.',
    'd4 d5 c4 e6 Nc3 c5 cxd5':
      'Against the Tarrasch, White isolates the d-pawn: after ...exd5, Nf3, g3 and Bg2 press on d5, and the endgame favours the side without the isolated pawn.',
    'd4 d5 c4 dxc4 Nf3':
      'Against the Queen\'s Gambit Accepted, White does not rush to recover the pawn: Nf3 stops ...e5, then e3 and Bxc4 win it back with easy development.',
    'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O':
      'The Classical QGA. White has the more active pieces; plans include a4 against ...b5, Qe2 and Rd1, and the central break e4 or d4-d5.',
  },
};
export default spec;

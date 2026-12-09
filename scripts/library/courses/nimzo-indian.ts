import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  id: 'course_nimzo_indian',
  title: 'Nimzo-Indian Defence',
  color: 'black',
  root: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'],
  description:
    'Pin the c3-knight, fight for e4 and be ready to give the bishop for a knight to saddle White with doubled c-pawns. One of the most respected defences to 1.d4.',
  summary:
    'Against 4.Qc2 and 4.e3 (Rubinstein) you castle and choose between ...d5, ...c5 and ...b6 set-ups following master practice. Against 4.a3 (Sämisch) and the Kmoch 4.f3 you aim for ...c5 and ...d5 to hit the c4-pawn. The key question in every line: when to take on c3, and whether White\'s bishop pair or your better structure counts more.',
  params: { minReach: 0.003, minMoveGames: 15, minGames: 40, maxPly: 28, chapterPly: 14, minChapterLines: 5 },
  ideas: {
    'd4 Nf6 c4 e6 Nc3 Bb4':
      'The Nimzo-Indian. The pin stops e4, and Black is ready to give the bishop for the c3-knight: doubled c-pawns and a fight for the light squares against White\'s bishop pair.',
    'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6':
      'The Rubinstein main line. Black has developed everything and pressures d4 with three pieces. White must decide about the c4/d5 tension; the classic continuation a3 Bxc3 bxc3 gives White the bishop pair for a weakened pawn front.',
    'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6 a3 Bxc3 bxc3 Qc7':
      '...Qc7 controls e5 and prepares ...dxc4 and ...e5: Black aims to free the centre so that the c3/c4 doubled pawns become a long-term target.',
    'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 a3 Bxc3+ bxc3 dxc4 Bxc4 c5':
      'Black takes the bishop pair from White and strikes back at once with ...c5, hitting d4 before White can push e4.',
    'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Ne2 d5 a3 Be7':
      'Against Ne2 White wants to recapture on c3 with the knight and keep a healthy structure, so the bishop retreats. The position is a Queen\'s Gambit Declined in which White\'s knight is less active on e2.',
    'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 b6':
      'The Classical Variation. White gets the bishop pair without doubled pawns, at the cost of time. Black develops fast with ...b6 and ...Bb7, fights for e4, and keeps the position closed for the knights.',
    'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 b6 Bg5 Bb7':
      'The bishop on b7 controls e4. Black plans ...d6 and ...Nbd7 (a Queen\'s Indian set-up), or ...h6 and ...d5 to open the game against White\'s king, which is still in the centre.',
    'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O e4 d5 e5 Ne4':
      'If White grabs the centre with e4, Black counters at once with ...d5; after e5 the knight jumps to e4 and ...c5 attacks the overextended centre.',
    'd4 Nf6 c4 e6 Nc3 Bb4 Nf3 b6':
      'Against the Three Knights, ...b6 and ...Bb7 aim at e4 and keep the option of ...Bxc3 when White plays a3.',
    'd4 Nf6 c4 e6 Nc3 Bb4 f3 d5 a3 Bxc3+ bxc3 c5':
      'Against the Kmoch (4.f3), which prepares e4, Black stops it with ...d5 and attacks the centre with ...c5 at once.',
    'd4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5':
      'The Sämisch. White has the bishop pair and doubled c-pawns; Black blocks the centre with ...c5, ...d6 and ...e5 or ...Nc6, and targets the c4-pawn with ...b6, ...Ba6 and ...Na5.',
    'd4 Nf6 c4 e6 Nc3 Bb4 Bg5 h6 Bh4 c5 d5 d6 e3 Bxc3+ bxc3 e5':
      'Against the Leningrad, Black fixes the doubled pawns on dark squares and builds a blockade with ...d6 and ...e5; the knights will find squares on d7 and f6 or g6.',
  },
};
export default spec;

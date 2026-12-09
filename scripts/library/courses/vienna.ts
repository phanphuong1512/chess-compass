import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  id: 'course_vienna',
  title: 'Vienna Game',
  color: 'white',
  root: ['e4', 'e5', 'Nc3'],
  description:
    'Develop the queen\'s knight first, keep f2-f4 in reserve and steer the game away from the Petroff and Berlin.',
  summary:
    'Against 2...Nf6 you play the Vienna Gambit 3.f4, opening the f-file and gaining space with e5. Against 2...Nc6 the bishop goes to c4 with d3 and Nge2 (or Qg4 against ...Bc5); against 2...Bc5 Nf3 hits e5. The choices follow what masters play. Lines stop where the middlegame plan is clear.',
  params: { minReach: 0.003, minMoveGames: 10, minGames: 30, maxPly: 24, chapterPly: 12, minChapterLines: 4 },
  choices: {
    'e4 e5 Nc3 Nf6': 'f4',
  },
  ideas: {
    'e4 e5 Nc3':
      'The knight comes out first so f2-f4 stays possible, and the Petroff and Berlin are off the board.',
    'e4 e5 Nc3 Nf6 f4':
      "The Vienna Gambit. f4 opens the f-file and, after ...d5 fxe5, the pawn on e5 cramps Black's kingside.",
    'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3':
      'Develop and defend e5. The e4-knight looks strong, so Qe2 or d3 comes next to chase it.',
    'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7 Qe2':
      'The queen hits the knight. After ...Nxc3 dxc3 the bishops open, the e5-pawn stays and White castles long with an attack.',
    'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Bc5 d4':
      'Gain the centre with tempo on the bishop; after ...Bb4 Bd2 the e4-knight runs short of squares.',
    'e4 e5 Nc3 Nc6 Bc4':
      'The bishop aims at f7. With the knight on c3 White can still choose f4 or a quiet d3 and Nge2.',
    'e4 e5 Nc3 Nc6 Bc4 Nf6 d3':
      'Keep e4 safe with a pawn. Plans: Nge2, castling and f4, or Bg5 and Nd5 against the f6-knight.',
    'e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Na5 Nge2':
      'Let Black take the bishop: after ...Nxc4 dxc4 White has the open d-file, a firm grip on d5 and quick development.',
    'e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bb4 Ne2':
      'Ne2 keeps the pawn structure intact if Black takes on c3, and the knight goes on to g3 toward f5.',
    'e4 e5 Nc3 Nc6 Bc4 Bc5 Qg4':
      'The queen hits g7 and the c5-bishop at once: Black must play ...Kf8 or ...g6, both weaken the king.',
    'e4 e5 Nc3 Bc5 Nf3':
      'Against 2...Bc5 Nf3 attacks e5; the fork trick Nxe5 and d4 is in the air if Black is careless.',
    'e4 e5 Nc3 d6 Bc4':
      'Against the passive ...d6 develop the bishop to its best square, then d3 and f4 with a kingside initiative.',
  },
};
export default spec;

import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  id: 'course_italian',
  title: 'Italian Game',
  color: 'white',
  root: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
  description:
    'The modern Giuoco Piano: c3, d3, a slow manoeuvre with the queen\'s knight and a long positional fight. The main weapon of today\'s elite against 1...e5.',
  summary:
    'Against 3...Bc5 you build c3 and d3, castle, play a4 and Re1, and route the b1-knight via d2-f1-g3; d3-d4 comes only when prepared. Against the Two Knights 3...Nf6 you choose the quiet 4.d3, which avoids the forcing Fried Liver theory. You learn when to break with d4 and when to aim pieces at the kingside.',
  params: { minReach: 0.003, minMoveGames: 15, minGames: 40, maxPly: 26, chapterPly: 14, minChapterLines: 4 },
  choices: {
    'e4 e5 Nf3 Nc6 Bc4 Bc5': 'c3',
    'e4 e5 Nf3 Nc6 Bc4 Nf6': 'd3',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6': 'd3',
  },
  ideas: {
    'e4 e5 Nf3 Nc6 Bc4':
      'The bishop aims at f7, the square only the king defends. White does not rush: the plan is c3 and d3, castling, and a d3-d4 break once the pieces support it.',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3':
      'c3 prepares d4 to take the centre, and gives the bishop a retreat on b3 or c2 if Black plays ...Na5.',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3':
      'The Giuoco Pianissimo. d3 keeps e4 safe and the centre closed for now. Typical set-up: O-O, Re1, a4, h3 and the knight tour Nbd2-f1-g3, with d4 only when it gains something.',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1':
      'Re1 defends e4 and frees f1 for the knight: Nbd2-f1-g3 (or e3) is the standard manoeuvre in these slow positions.',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 a6 O-O Ba7':
      'Black keeps the bishop on the a7-g1 diagonal, out of reach of a later d4 or b4. White carries on with the same plan: Re1 or a4, Nbd2 and h3.',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 O-O O-O d5':
      'Black frees the game with an early ...d5. After the exchange on d5 the e5-pawn is Black\'s weak point: Re1 hits it at once.',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6 d4':
      'Without ...Nf6 in, e4 is not attacked, so White strikes in the centre at once. After ...exd4 cxd4 White has the ideal pawn pair on e4 and d4.',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3':
      'Against the Two Knights, 4.d3 sidesteps the forcing theory of 4.Ng5 and 4.d4 and leads to the same slow manoeuvring game as the Giuoco Pianissimo.',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6':
      'A Ruy Lopez-like structure without the Lopez bishop. White plays a4 for space on the queenside, c3, and the Nbd2-f1-g3 route; the bishop retreats to a2 if Black plays ...Na5.',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 h6 O-O d6 c3':
      'Black keeps the king in the centre to try ...g5 and a kingside pawn storm. White answers in the centre: d4 or b4 open lines before Black\'s attack gets going.',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 d5 exd5 Nxd5 O-O':
      'An Open Game with White a tempo up: castle first, then Re1 to press e5. The d5-knight can be chased with a later Nbd2-e4 or c4 ideas.',
  },
};
export default spec;

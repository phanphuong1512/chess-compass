import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  id: 'course_english',
  title: 'English Opening',
  color: 'white',
  root: ['c4'],
  description:
    'Control d5 from the flank, fianchetto the king\'s bishop and choose the structure. A flexible system that can transpose to many openings on your terms.',
  summary:
    'Against 1...e5 you play a reversed Sicilian with Nc3, g3 and Bg2. Against 1...c5 you meet the Symmetrical with the same set-up, and against 1...Nf6 and 1...e6 you keep options open for d4 later. The course follows master practice and stops where the pawn structure and plans are fixed.',
  params: { minReach: 0.003, minMoveGames: 15, minGames: 40, maxPly: 22, chapterPly: 12, minChapterLines: 5 },
  ideas: {
    c4: 'The English. White controls d5 from the flank and keeps the centre pawns flexible. Many lines transpose to 1.d4 openings; the course follows them where master practice goes.',
    'c4 e5 Nc3':
      'Against 1...e5 the English is a Sicilian with colours reversed and a tempo more. Nc3, g3 and Bg2 aim at d5 and the long diagonal.',
    'c4 e5 Nc3 Nf6 Nf3 Nc6 g3':
      'The Four Knights English. After g3 and Bg2, a Black ...d5 is met by cxd5 and pressure on the d5-knight; the pin ...Bb4 is harmless once White has castled.',
    'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5':
      'An Open Sicilian with colours reversed: Black has the central space, White an extra tempo. Bg2 and O-O pile up on the long diagonal against the d5-knight and b7.',
    'c4 e5 Nc3 Nc6 g3':
      'The Closed English. White plays Bg2 and d3, then expands on the queenside with Rb1, a3 and b4, while Black looks for play on the kingside with ...f5.',
    'c4 e6 Nc3 d5 d4':
      'Against ...e6 and ...d5, d4 transposes to the Queen\'s Gambit Declined, the most testing way to meet Black\'s set-up.',
    'c4 e6 Nc3 d5 d4 Nf6 cxd5 exd5 Bg5':
      'The Exchange QGD. The structure is fixed; White plans the minority attack (b4-b5 against the c6-pawn) or a central push with f3 and e4.',
    'c4 c5 Nf3':
      'The Symmetrical English. White keeps both d4 and g3 in reserve and picks the plan after Black has placed the knights.',
    'c4 g6 d4':
      'Against 1...g6 White takes the centre with d4 and then e4, before Black can contest it with ...Bg7 and ...c5.',
    'c4 c6 Nf3 d5 e3':
      'e3 defends c4 calmly: if Black takes on c4, Bxc4 regains the pawn at once. The game becomes a quiet Slav structure with White\'s pieces developed naturally.',
  },
};
export default spec;

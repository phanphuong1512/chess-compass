import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  id: 'course_catalan',
  title: 'Catalan Opening',
  color: 'white',
  root: ['d4', 'Nf6', 'c4', 'e6', 'g3'],
  description:
    'Fianchetto the king\'s bishop against ...e6 and press on the long diagonal. Kramnik\'s and Carlsen\'s way of squeezing the Queen\'s Gambit Declined.',
  summary:
    'In the Open Catalan Black takes on c4 and you regain the pawn with Qc2 or Qa4 while the g2-bishop eyes b7. In the Closed Catalan you finish development and expand with Qc2, Rd1 and e4. Against ...Bb4+ you block with Bd2 and keep the pressure. Lines follow master practice to the point where the plan is set.',
  params: { minReach: 0.003, minMoveGames: 15, minGames: 40, maxPly: 26, chapterPly: 14, minChapterLines: 5 },
  ideas: {
    'd4 Nf6 c4 e6 g3':
      'The Catalan. The bishop goes to g2 and presses the long diagonal towards d5 and b7. White is willing to give the c4-pawn for a lasting grip on the queenside and the light squares.',
    'd4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3':
      'The Open Catalan. White develops first and wins the pawn back later with the queen or a knight. Black\'s problem piece is the c8-bishop, blocked by its own e6-pawn and facing the g2-bishop.',
    'd4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 Nc6 Qa4':
      'Qa4 pins the c6-knight and threatens Qxc4 at once, before Black can support the pawn with ...b5.',
    'd4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 c5 O-O Nc6 Qa4':
      'Black hits d4 with ...c5 but has not castled. Qa4 regains c4 with tempo, using the pin on the c6-knight and the open long diagonal.',
    'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2':
      'The main line of the Open Catalan. Qc2 recovers c4 and keeps an eye on e4. If Black prepares ...b5 to hold the pawn, a4 hits the chain from the side.',
    'd4 Nf6 c4 e6 g3 d5 Bg2 Bb4+ Bd2':
      'The check tries to lure the bishop to d2, where it blocks the b1-knight. Bd2 is the answer; if Black retreats with ...Be7, the extra moves change little and White keeps the usual plan.',
    'd4 Nf6 c4 e6 g3 c5 d5':
      'Against ...c5 White gains space with d5. After ...exd5 cxd5 it is a Modern Benoni in which the g2-bishop is already on its best diagonal, a good version for White.',
    'd4 Nf6 c4 e6 g3 Bb4+ Bd2':
      'The Bogo-Indian move order. Bd2 offers the trade of dark-squared bishops; Black usually keeps the tension with ...Qe7 or ...a5 and plays for a solid dark-square set-up.',
  },
};
export default spec;

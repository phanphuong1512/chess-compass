import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  id: 'course_vienna',
  title: 'Vienna Game',
  color: 'white',
  root: ['e4', 'e5', 'Nc3'],
  description:
    'Develop the queen\'s knight first, keep f2-f4 in reserve and steer the game away from the Petroff and Berlin.',
  summary:
    'Against 2...Nf6 you play the Vienna Gambit 3.f4, opening the f-file and gaining space with e5. Against 2...Nc6 and 2...Bc5 the knight on c3 supports a later f4 or a quiet g3 / Bg2 set-up, following what masters play. Lines stop where the middlegame plan is clear.',
  params: { minReach: 0.003, minMoveGames: 10, minGames: 30, maxPly: 24, chapterPly: 12, minChapterLines: 4 },
  choices: {
    'e4 e5 Nc3 Nf6': 'f4',
  },
  ideas: {},
};
export default spec;

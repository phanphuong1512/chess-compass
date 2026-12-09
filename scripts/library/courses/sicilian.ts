import type { CourseSpec } from '../types';

/*
 * One course for the whole Sicilian as Black. The open main line branches at move 5 into the
 * two systems (Najdorf, Dragon); every anti-Sicilian (Alapin, Closed, Grand Prix, Rossolimo /
 * Moscow, Smith-Morra) is a chapter of the same course, not a course of its own.
 */
const spec: CourseSpec = {
  id: 'course_sicilian_classical',
  title: 'Sicilian Defence',
  color: 'black',
  root: ['e4', 'c5'],
  description:
    'The whole Sicilian as Black in one course: the Najdorf and the Dragon against the Open Sicilian, and every anti-Sicilian White tries, each as its own chapter.',
  summary:
    'After 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 you have two systems. The Najdorf (5...a6) keeps every option: ...e5 or ...e6, against the English Attack, 6.Bg5, 6.Be2, 6.Bc4 and the rest. The Dragon (5...g6) puts the bishop on the long diagonal and races White on opposite wings in the Yugoslav Attack. The Alapin, Closed, Grand Prix, Moscow and Smith-Morra are chapters of the same course, answered the way masters do.',
  params: { minReach: 0.0015, minMoveGames: 12, minGames: 30, maxPly: 30, chapterPly: 16, minChapterLines: 6 },
  choices: {
    'e4 c5 Nf3': 'd6',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4': 'Nf6',
  },
  systems: {
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3': ['a6', 'g6'],
  },
  ideas: {},
};
export default spec;

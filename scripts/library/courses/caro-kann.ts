import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  id: 'course_caro_kann',
  title: 'Caro-Kann Defence',
  color: 'black',
  root: ['e4', 'c6'],
  description:
    'A sound, structurally healthy answer to 1.e4: ...d5 challenges the centre at once and the light-squared bishop gets out before ...e6.',
  summary:
    'Against the Classical (3.Nc3/3.Nd2 dxe4 4.Nxe4) you play 4...Bf5, trading the problem bishop and building a ...c6/...e6 shell. Against the Advance you develop ...Bf5, ...e6 and strike with ...c5. The Exchange and Panov lines lead to symmetrical or IQP structures where you know the standard plans. Two Knights and other second moves are covered as masters meet them.',
  params: { minReach: 0.003, minMoveGames: 15, minGames: 40, maxPly: 26, chapterPly: 14, minChapterLines: 5 },
  choices: {
    'e4 c6 d4': 'd5',
    'e4 c6 Nc3': 'd5',
    'e4 c6 Nf3': 'd5',
    'e4 c6 c4': 'd5',
    'e4 c6 d4 d5 Nc3': 'dxe4',
    'e4 c6 d4 d5 Nd2': 'dxe4',
    'e4 c6 d4 d5 Nc3 dxe4 Nxe4': 'Bf5',
    'e4 c6 d4 d5 Nd2 dxe4 Nxe4': 'Bf5',
    'e4 c6 d4 d5 e5': 'Bf5',
    'e4 c6 d4 d5 exd5': 'cxd5',
    'e4 c6 Nc3 d5 Nf3': 'Bg4',
  },
  ideas: {
    'e4 c6':
      'The Caro-Kann prepares ...d5 with the c-pawn, so after an exchange on d5 Black recaptures with a pawn and keeps a firm centre. Unlike the French, the c8-bishop gets out before ...e6 closes it in.',
    'e4 c6 d4 d5 e5 Bf5':
      'Advance Variation. The bishop goes outside the pawn chain first, then ...e6. Black\'s lever is ...c5 against d4, the base of White\'s chain; ...Nc6, ...Qb6 and ...Ne7 add pressure on d4.',
    'e4 c6 d4 d5 e5 Bf5 Nf3 e6':
      'Short Variation (4.Nf3, 5.Be2): White develops quietly, castles and chooses c3 or Nbd2-b3. Black completes ...Nd7 and ...Ne7, often with ...h6 so the bishop can drop to h7 when Nh4 comes.',
    'e4 c6 d4 d5 e5 Bf5 Nc3 e6 g4 Bg6 Nge2 c5':
      'Against the Bayonet (5.g4) Black hits the centre at once: a wing attack is best met by a central counter. White\'s pawn advances leave weaknesses that ...c5 and ...Nc6 exploit.',
    'e4 c6 d4 d5 e5 Bf5 h4 h5':
      'Tal Variation (4.h4): White threatens g4 and h5 to trap the bishop. ...h5 stops the h-pawn; g5 becomes a hole, but the bishop stays safe and Black continues ...e6 and ...c5.',
    'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5':
      'Classical Variation: the bishop develops with gain of time on the e4-knight. White chases it with Ng3 and h4-h5 to gain kingside space.',
    'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6':
      '...h6 keeps a retreat on h7. After h5 Bh7 White\'s h5-pawn cramps g6 but can become a target later. Black trades light-squared bishops after Bd3 and has no bad piece.',
    'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6':
      'The main-line structure. Black develops ...Ngf6, ...Be7 or ...Qc7, often castles queenside when White does, and prepares ...c5 to challenge d4.',
    'e4 c6 d4 d5 exd5 cxd5':
      'Exchange Variation: a symmetrical structure, but Black\'s c8-bishop is not blocked. Black develops ...Nc6, ...Nf6 and ...Bg4 and can aim for the minority attack ...b5-b4 on the queenside.',
    'e4 c6 d4 d5 exd5 cxd5 c4':
      'Panov Attack: White accepts an isolated d-pawn after cxd5 in return for active pieces. Black blockades d5 with a knight and welcomes exchanges, which make the isolated pawn weaker.',
    'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Bb4':
      '...Bb4 pins the c3-knight and adds control of e4 and d5. Black castles, plays ...Nc6 and ...Nxd5, and later puts a rook on the d-file.',
    'e4 c6 Nc3 d5 Nf3 Bg4':
      'Two Knights: Black pins the f3-knight. After h3 Bxf3 Qxf3 e6 Black has a solid centre and quick development; White has the bishop pair and must avoid falling behind.',
  },
};
export default spec;

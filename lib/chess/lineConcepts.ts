import { Chess } from 'chess.js';
import { tk } from '@/lib/i18n';
import { classifyPawnStructure, STRUCTURES } from './dossier/pawnStructure';

export interface SideConcept {
  attack: string;
  defense: string;
}

export interface LineConcepts {
  source: 'opening' | 'structure' | 'position';
  title: string;
  structureName: string | null;
  white: SideConcept;
  black: SideConcept;
}

interface CuratedConceptEntry {
  match: (eco: string, nameLower: string) => boolean;
  title: string;
  white: SideConcept;
  black: SideConcept;
}

const CURATED_CONCEPTS: CuratedConceptEntry[] = [
  {
    match: (_, n) => n.includes('najdorf'),
    title: 'Sicilian Defense: Najdorf',
    white: {
      attack: tk('Storm the kingside with f3, Be3, Qd2, g4-g5 or target d5/e6 with Bg5 and f4.'),
      defense: tk('Guard the c-file and e4 pawn; stop ...d5 and ...b5 counterplay too early.'),
    },
    black: {
      attack: tk('Expand on the queenside with ...b5, ...Bb7, ...Rc8 and hit the e4 pawn or sacrifice the exchange on c3.'),
      defense: tk('Control d5 and shield the king on e7/h8 against f4-f5 or g4-g5 pawn storms.'),
    },
  },
  {
    match: (_, n) => n.includes('dragon'),
    title: 'Sicilian Defense: Dragon',
    white: {
      attack: tk('Launch the Yugoslav Attack (Be3, f3, Qd2, h4-h5) to rip open the h-file after 0-0-0.'),
      defense: tk('Protect queenside castled squares from ...b5 and the long h8-a1 diagonal; avoid hanging c3.'),
    },
    black: {
      attack: tk('Aim the g7 bishop down the h8-a1 diagonal, push ...b5-...b4 and trade knights on c3 via ...Rxc3.'),
      defense: tk('Slow h4-h5 with ...h5 when possible or prepare ...Qa5/...Rfc8 counter-threats before White opens the h-file.'),
    },
  },
  {
    match: (_, n) => n.includes('alapin'),
    title: 'Sicilian Defense: Alapin',
    white: {
      attack: tk('Build a classical e4+d4 pawn center and generate active piece pressure if Black concedes an IQP or space.'),
      defense: tk('Keep the d4 pawn well-supported with Nf3/Bc2 and avoid falling behind in development on d5.'),
    },
    black: {
      attack: tk('Strike the center early with ...d5 or ...Nf6, targeting e4 and White’s c3 square.'),
      defense: tk('Neutralize White’s d4+e4 duo cleanly without losing tempi with the early queen.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('B2') || eco.startsWith('B3') || eco.startsWith('B4') || eco.startsWith('B5') || eco.startsWith('B6') || eco.startsWith('B7') || eco.startsWith('B8') || eco.startsWith('B9') || n.includes('sicilian'),
    title: 'Sicilian Defense',
    white: {
      attack: tk('Use central space and kingside piece coordination (f4, Bc4/Be2, Qd2) to attack before Black breaks through.'),
      defense: tk('Defend the half-open c-file and e4 square; watch out for tactical ...d5 breaks.'),
    },
    black: {
      attack: tk('Generate asymmetrical counterplay on the half-open c-file with ...Rc8, ...a6-...b5 and ...d5.'),
      defense: tk('Cover d5/d6 weak squares and tuck the king safely before opening lines in the center.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('B1') || n.includes('caro-kann'),
    title: 'Caro-Kann Defense',
    white: {
      attack: tk('Claim central space with e5 or attack kingside castling with h4-h5 and Bd3/Nf3.'),
      defense: tk('Prevent Black’s ...c5 break from undermining d4 and avoid overextending the center pawns.'),
    },
    black: {
      attack: tk('Challenge White’s center with ...c5 and ...Nc6, targeting d4 and activating the c8 bishop.'),
      defense: tk('Maintain a rock-solid pawn chain (c6-d5-e6) and finish development before White’s kingside initiative peaks.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('C0') || eco.startsWith('C1') || n.includes('french'),
    title: 'French Defense',
    white: {
      attack: tk('Press the kingside with e5 space advantage (Qg4, Bd3, h4) targeting g7 and h7.'),
      defense: tk('Support the d4 base of the pawn chain against ...c5 and ...Qb6.'),
    },
    black: {
      attack: tk('Strike the base of White’s chain with ...c5 and ...Nc6, adding ...f6 to break up e5.'),
      defense: tk('Shield g7/h7 when castling short and find a good square or trade for the light-squared c8 bishop.'),
    },
  },
  {
    match: (_, n) => n.includes('vienna'),
    title: 'Vienna Game',
    white: {
      attack: tk('Prepare f4 gambit pushes or attack f7 quickly with Bc4, Qh5/Qg4 and rapid kingside piece play.'),
      defense: tk('Avoid opening the e-file prematurely with the king still on e1; answer ...d5 counter-strikes cleanly.'),
    },
    black: {
      attack: tk('Meet early kingside aggression with the central ...d5 break or challenge f4 with ...Nc6/...Bc5.'),
      defense: tk('Reinforce e5 and f7 and avoid falling into premature f4-f5 or Bxf7+ tactical traps.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('C5') || n.includes('italian') || n.includes('giuoco'),
    title: 'Italian Game',
    white: {
      attack: tk('Build slowly with c3-d3, maneuver Nb1-d2-f1-g3, and pressure f7/a2-g8 with the c4/b3 bishop.'),
      defense: tk('Guard the e4 pawn and prepare against ...d5 or ...Na5 chasing the light-squared bishop.'),
    },
    black: {
      attack: tk('Counter-attack the center with ...d5, expand on the queenside (...a5/...b5) or target f2 with ...Bc5/...Ng4.'),
      defense: tk('Neutralize pressure on f7 and the a2-g8 diagonal with ...d6, ...Be6 trades or ...0-0.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('C6') || eco.startsWith('C7') || eco.startsWith('C8') || eco.startsWith('C9') || n.includes('ruy lopez') || n.includes('spanish'),
    title: 'Ruy Lopez',
    white: {
      attack: tk('Sustain long-term pressure on e5 with c3-d4 and Nb1-d2-f1-g3 while probing the kingside.'),
      defense: tk('Protect e4 and avoid conceding the center to ...d5 or queenside counterplay like ...Na5-...c5.'),
    },
    black: {
      attack: tk('Fight for the c-file or center with ...c5, ...d5 (Marshall/Chigorin plans) or ...f5 breaks.'),
      defense: tk('Keep the e5 strongpoint intact with ...d6/...Be7 or hold the solid Berlin/Breyer structure.'),
    },
  },
  {
    match: (_, n) => n.includes('scotch'),
    title: 'Scotch Game',
    white: {
      attack: tk('Seize central space after Nxc6/Nxd4, activate pieces rapidly on open diagonals and press the kingside.'),
      defense: tk('Keep the e4 pawn and kingside safe from fast counter-attacks down the e-file or g2.'),
    },
    black: {
      attack: tk('Use rapid development (...Bc5, ...Qf6, ...Nf6) and hit e4 or d4 before White consolidates.'),
      defense: tk('Resolve the central tension cleanly without leaving damaged queenside pawns uncompensated.'),
    },
  },
  {
    match: (_, n) => n.includes('london'),
    title: 'London System',
    white: {
      attack: tk('Anchor a knight on e5 supported by f4, push h4-h5 or break with e4 once developed.'),
      defense: tk('Cover the b2 square against ...Qb6 and answer early ...c5/...dxc4 challenges smoothly.'),
    },
    black: {
      attack: tk('Pressure d4 and b2 early with ...c5, ...Nc6 and ...Qb6, or challenge the f4 bishop with ...Bd6.'),
      defense: tk('Prevent a knight from settling unchallenged on e5 and keep the e6-f7 fortress tight.'),
    },
  },
  {
    match: (_, n) => n.includes('slav'),
    title: 'Slav Defense',
    white: {
      attack: tk('Push e4 in the center, expand on the queenside with a4-b4, or build pressure along the c-file.'),
      defense: tk('Avoid leaving b2 or c4 exposed to ...dxc4 and ...b5.'),
    },
    black: {
      attack: tk('Win time on the queenside with ...dxc4, ...b5, or strike the center cleanly with ...c5 or ...e5.'),
      defense: tk('Keep d5 anchored with c6 and develop the light-squared c8 bishop outside the pawn chain.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('D3') || eco.startsWith('D4') || eco.startsWith('D5') || eco.startsWith('D6') || n.includes("queen's gambit"),
    title: "Queen's Gambit",
    white: {
      attack: tk('Launch a queenside minority attack (b4-b5), pressure the c-file or break centrally with e3-e4.'),
      defense: tk('Control the e4 outpost and avoid isolated/hanging pawns without dynamic piece compensation.'),
    },
    black: {
      attack: tk('Free the position with ...c5 or ...e5 breaks, or attack the kingside via ...Ne4 and ...f5.'),
      defense: tk('Activate the light-squared c8 bishop via ...b6-...Bb7 and guard the c6/d5 dark squares.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('E6') || eco.startsWith('E7') || eco.startsWith('E8') || eco.startsWith('E9') || n.includes("king's indian"),
    title: "King's Indian Defense",
    white: {
      attack: tk('Smash the queenside with c5, b4, Rac1 and c5xd6/c5-c6 while the center stays closed.'),
      defense: tk('Fortify e4/g2/h2 against Black’s ...f5-f4 and ...g5-g4 kingside avalanche.'),
    },
    black: {
      attack: tk('Close the center and launch a ferocious kingside storm with ...f5, ...g5, ...Rf7-g7 and ...Nf6-h5-f4.'),
      defense: tk('Slow down White’s c5 queenside breakthrough with ...a5/...c5 or sacrifice on c6 only for winning kingside attack.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('E2') || eco.startsWith('E3') || eco.startsWith('E4') || eco.startsWith('E5') || n.includes('nimzo'),
    title: 'Nimzo-Indian Defense',
    white: {
      attack: tk('Use the bishop pair and build a strong central steamroller with f3 and e4.'),
      defense: tk('Protect the doubled c-pawns (if dxc3) from static blockade on c4/c5.'),
    },
    black: {
      attack: tk('Blockade White’s c4 pawn on the dark squares (...c5, ...Nc6, ...b6, ...Ba6, ...Na5) and target the e4 square.'),
      defense: tk('Counter White’s central e4-f3 expansion with ...d5 or ...c5 before White’s bishop pair opens the board.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('E0') || n.includes('catalan'),
    title: 'Catalan Opening',
    white: {
      attack: tk('Exert long-term pressure along the h1-a8 diagonal with Bg2, recover c4 actively, and open lines on the queenside.'),
      defense: tk('Avoid trading off the strong g2 bishop cheaply or letting Black hold an extra pawn safely.'),
    },
    black: {
      attack: tk('Challenge the long diagonal with ...c5, ...Nc6 or try to counter-attack White’s queenside dark squares.'),
      defense: tk('Blunt the g2 bishop with ...c6/...d5 or give back the c4 pawn in exchange for rapid piece development.'),
    },
  },
  {
    match: (eco, n) => eco.startsWith('A1') || eco.startsWith('A2') || eco.startsWith('A3') || n.includes('english'),
    title: 'English Opening',
    white: {
      attack: tk('Combine g3-Bg2 with queenside expansion (Rb1, b4-b5) and pressure along the a8-h1 diagonal.'),
      defense: tk('Guard the d4 outpost from an entrenched Black knight and neutralize ...e4/...f5 kingside play.'),
    },
    black: {
      attack: tk('Fight for d4/d5 with ...e5-...Bb4/...f5 or reverse-Sicilian ...d5 breaks.'),
      defense: tk('Keep queenside pawns from collapsing under White’s c4-b4 push and watch the long diagonal.'),
    },
  },
  {
    match: (eco, n) => eco === 'B01' || n.includes('scandinavian'),
    title: 'Scandinavian Defense',
    white: {
      attack: tk('Gain tempi attacking the early Black queen with Nc3 and d4-c4, building a rapid lead in development.'),
      defense: tk('Keep the d4 pawn well-defended against Black’s ...Nc6, ...Bg4 and ...0-0-0 pressure.'),
    },
    black: {
      attack: tk('Castle long (...0-0-0), pile up on d4 with ...Nc6/...Bg4/...e5 and target White’s kingside.'),
      defense: tk('Establish a solid c6-e6 light-square structure so the queen retreats cleanly without losing time.'),
    },
  },
];

function findKingSquare(chess: Chess, color: 'w' | 'b'): string | null {
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const piece = board[r][f];
      if (piece && piece.type === 'k' && piece.color === color) {
        return `${String.fromCharCode(97 + f)}${8 - r}`;
      }
    }
  }
  return null;
}

function kingWing(square: string | null): 'kingside' | 'queenside' | 'center' {
  if (!square) return 'center';
  const file = square[0];
  if (file === 'g' || file === 'h') return 'kingside';
  if (file === 'a' || file === 'b' || file === 'c') return 'queenside';
  return 'center';
}

function fallbackPositionConcepts(fen: string): {
  title: string;
  white: SideConcept;
  black: SideConcept;
} {
  try {
    const chess = new Chess(fen);
    const wk = kingWing(findKingSquare(chess, 'w'));
    const bk = kingWing(findKingSquare(chess, 'b'));

    if (wk !== 'center' && bk !== 'center' && wk !== bk) {
      return {
        title: tk('Opposite-side castling race'),
        white: {
          attack:
            wk === 'queenside'
              ? tk('Push g4-h4-h5 on the kingside to open files against Black’s king.')
              : tk('Push a4-b4-b5 on the queenside to crack open Black’s castled shelter.'),
          defense: tk('Keep queenside/kingside pawn shields intact and defend against sacrifice motifs on the front pawns.'),
        },
        black: {
          attack:
            bk === 'kingside'
              ? tk('Push ...a5-...b5-...b4 or ...c5 on the queenside to break open files toward White’s king.')
              : tk('Push ...g5-...h5-...h4 on the kingside to attack White’s castled king first.'),
          defense: tk('Avoid weakening moves in front of your own king and slow enemy pawn advances with active counter-threats.'),
        },
      };
    }

    if (wk === 'center' && bk === 'center') {
      return {
        title: tk('Opening mobilization'),
        white: {
          attack: tk('Fight for central squares (e4/d4/e5/d5), develop minor pieces toward the center, and prepare to open files if Black delays castling.'),
          defense: tk('Complete kingside development and castle cleanly before opening central e/d files.'),
        },
        black: {
          attack: tk('Contest central space with ...d5/...c5/...e5 breaks and target exposed minor pieces on the central diagonals.'),
          defense: tk('Do not lag in development; secure king safety via castling before contesting sharp central complications.'),
        },
      };
    }

    return {
      title: tk('Middlegame struggle'),
      white: {
        attack: tk('Place rooks on open or half-open files, improve the worst-placed minor piece toward forward outposts, and test the enemy pawn base.'),
        defense: tk('Guard back-rank weaknesses and keep enemy knights out of central/kingside outposts.'),
      },
      black: {
        attack: tk('Look for timely central pawn breaks (...c5, ...d5, or ...e5) to activate rooks and counter-attack weakened squares.'),
        defense: tk('Consolidate pawn weaknesses, trade off White’s most active attacking piece, and keep king safety covered.'),
      },
    };
  } catch {
    return {
      title: tk('Balanced position'),
      white: {
        attack: tk('Coordinate pieces toward central outposts and challenge Black’s pawn chain.'),
        defense: tk('Maintain king safety and protect undefended central pawns.'),
      },
      black: {
        attack: tk('Prepare a central pawn break to activate your pieces and create counterplay.'),
        defense: tk('Keep the king sheltered and neutralize White’s most active minor piece.'),
      },
    };
  }
}

/**
 * Generates attacking and defensive concepts for both White and Black
 * for any position in a repertoire line.
 */
export function analyzeLineConcepts(
  fen: string,
  opening?: { eco?: string; name?: string } | null
): LineConcepts {
  const eco = (opening?.eco || '').trim().toUpperCase();
  const nameLower = (opening?.name || '').trim().toLowerCase();
  const isStarting = fen.startsWith('rnbqkbnr/pppppppp/8/8/');
  const structureHit = isStarting ? { id: 'other' as const, owner: null } : classifyPawnStructure(fen);
  const structureName = structureHit.id !== 'other' ? STRUCTURES[structureHit.id].name : null;

  if (eco || nameLower) {
    const matched = CURATED_CONCEPTS.find((entry) => entry.match(eco, nameLower));
    if (matched) {
      return {
        source: 'opening',
        title: matched.title,
        structureName,
        white: matched.white,
        black: matched.black,
      };
    }
  }

  if (structureHit.id !== 'other') {
    const info = STRUCTURES[structureHit.id];
    const whiteOwns = structureHit.owner === 'w' || structureHit.owner === null;
    return {
      source: 'structure',
      title: info.name,
      structureName: info.name,
      white: {
        attack: whiteOwns ? info.planWith : info.planAgainst,
        defense: whiteOwns ? info.planAgainst : info.planWith,
      },
      black: {
        attack: whiteOwns ? info.planAgainst : info.planWith,
        defense: whiteOwns ? info.planWith : info.planAgainst,
      },
    };
  }

  const pos = fallbackPositionConcepts(fen);
  return {
    source: 'position',
    title: pos.title,
    structureName: null,
    white: pos.white,
    black: pos.black,
  };
}

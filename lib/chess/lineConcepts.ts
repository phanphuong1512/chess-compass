import { Chess } from 'chess.js';
import { tk } from '@/lib/i18n';
import { classifyPawnStructure, STRUCTURES, type StructureId } from './dossier/pawnStructure';

export interface SideConcept {
  attack: string;
  defense: string;
  motifs: string[];
}

export interface LineConcepts {
  source: 'opening' | 'structure' | 'position';
  title: string;
  structureName: string | null;
  typicalStructure: string | null;
  structureNote: string | null;
  isGenericStart?: boolean;
  white: SideConcept;
  black: SideConcept;
}

interface StructureConceptSpec {
  note: string;
  withSide: SideConcept;
  againstSide: SideConcept;
}

const STRUCTURE_CONCEPTS: Partial<Record<StructureId, StructureConceptSpec>> = {
  carlsbad: {
    note: tk('Asymmetric d4/c3-c6/d5 pawns (Carlsbad): owner attacks the queenside minority or breaks e3-e4; defender counterattacks on the kingside.'),
    withSide: {
      attack: tk('Execute the Minority Attack (Rb1, a3, b4-b5 then bxc6) to isolate or saddle c6 as a backward target on the semi-open c-file, OR castle kingside and push central break Nge2 + f3 + e4.'),
      defense: tk('Deny ...Ne4 jumps with f3/Qc2/Nd2, restrain queenside counterplay (...a5/...b5 blocking b4), and trade dark-squared bishops cleanly only when e4 is secure.'),
      motifs: ['Rb1 + b4-b5', 'bxc6 → c-file', 'Nge2 + f3-e4'],
    },
    againstSide: {
      attack: tk('Create kingside counterplay with ...Ne4, ...f5, ...Rf6-h6 or ...Nf8-g6 targeting castling squares; meet b4 with ...b5 + ...Nb6-c4 outpost or counter in the center with ...c5.'),
      defense: tk('Solve the problem light-squared c8 bishop (...Bf5/...Bg4 or ...Re8 + ...Nf8) before it gets trapped behind pawns, and avoid passive defense of c6 without active counter-threats.'),
      motifs: ['...Ne4 + ...f5', '...Nf8-g6', '...a6 / ...b5'],
    },
  },
  iqp: {
    note: tk('Isolated Queen Pawn (IQP): the d-pawn grants central space, open e/c files, and e5/c5 outposts, at the cost of a long-term endgame weakness if minor pieces are traded.'),
    withSide: {
      attack: tk('Avoid piece trades, plant a knight on e5 (backed by c2-bishop + Qd3 battery on b1-h7), use the open c/e files for rooks, and look for the timed d4-d5 break to open lines.'),
      defense: tk('Do not let the defender blockade d5 permanently with a knight, and avoid simplifying into minor-piece/rook endgames where the isolated pawn simply drops.'),
      motifs: ['Ne5 + Qd3/Bc2', 'd4-d5!', 'Re1 + Bh7+'],
    },
    againstSide: {
      attack: tk('Trade two pairs of minor pieces (especially the attacking light-squared bishop), sink an eternal knight onto the d5 blockade square, and gang up on the isolated pawn down the d-file.'),
      defense: tk('Control d5 + e4 tightly, meet timed d4-d5 tactical breaks without dropping f7/h7, and relieve pressure on the b1-h7 diagonal.'),
      motifs: ['Blockade d5', '...Nd5 / ...Be6', 'Trade minors → EG'],
    },
  },
  'hanging-pawns': {
    note: tk('Hanging pawns (c+d duo): dynamic midgame space and half-open b/e files, vulnerable to blockade or frontal rook pressure if forced to advance prematurely.'),
    withSide: {
      attack: tk('Keep pawns side-by-side (c4+d4) until tactical support is ready, place rooks on the half-open b/e files, and push d4-d5 or c4-c5 only when piece coordination opens lines favorably.'),
      defense: tk('Never push c5 or d5 without full tactical backing—leaving a backward partner pawn creates static holes on the dark squares.'),
      motifs: ['Keep c+d duo', 'd4-d5 / c4-c5', 'Rb1 / Re1'],
    },
    againstSide: {
      attack: tk('Pile rooks and queens against c+d to provoke an advance (...Bg4, ...Rac8, ...Rd8), then immediately blockade the resulting backward/isolated square with a knight.'),
      defense: tk('Maintain control over both breaking squares (d5 and c5) so neither pawn can open lines with tempo against your king.'),
      motifs: ['Provoke c5/d5', '...Rc8 + ...Rd8', 'Blockade weak sq'],
    },
  },
  hedgehog: {
    note: tk('Hedgehog formation (a6-b6-d6-e6): coiled elastic shell inviting the opponent to overextend before unleashing ...b5 or ...d5 counter-breaks.'),
    withSide: {
      attack: tk('Maintain central bind (c4+e4), restrict ...b5 and ...d5 with Qd2/Rad1/Be3, and build slowly on the kingside (f3-g4-h4 or f4-f5) without loosening your own center.'),
      defense: tk('Never launch premature pawn advances that expose c4, e4, or b4 to a sudden counter-striking ...d5 or ...b5 breakout.'),
      motifs: ['Restrain ...b5/...d5', 'c4 + e4 bind', 'Slow f3-g4'],
    },
    againstSide: {
      attack: tk('Coil rooks on c8/d8, put bishops on b7/e7, wait patiently for the opponent to over-commit, then explode with timed ...b5 or ...d5 breaks (even as a pawn sacrifice).'),
      defense: tk('Keep every pawn protected along ranks 6-7, avoid weakening dark squares around the king, and keep tension without releasing the bind unfavorably.'),
      motifs: ['...b6-Bb7', '...Qc7 / ...Rc8', '...b5! / ...d5!'],
    },
  },
  maroczy: {
    note: tk('Maroczy Bind (c4+e4 clamp): clamps down on ...d5 and ...b5, giving long-lasting space while the cramped side fights for minor-piece exchanges.'),
    withSide: {
      attack: tk('Keep knights out of d4, avoid unnecessary minor-piece trades, place knights on c3/f3 and bishops on e3/e2 (or g3-Bg2), then gradually squeeze the queenside or play f4-f5.'),
      defense: tk('Guard d4 with Nc3 + Be3/Nc2 so ...Nd4 or ...d5 cannot equalize cleanly.'),
      motifs: ['c4+e4 clamp', 'Deny ...d5/...b5', 'f4 / Nd5'],
    },
    againstSide: {
      attack: tk('Look for tactical ...b5 or ...d5 breaks (e.g. ...a6 + ...b5 or ...Nxd4/...Bc6), OR close the queenside and pivot to ...f5 counterplay on the kingside.'),
      defense: tk('Avoid passive stagnation: trade off at least two minor pieces cleanly to ease the space cramp.'),
      motifs: ['Trade 2 minors', '...a6 + ...b5!', '...f5 counter'],
    },
  },
  stonewall: {
    note: tk('Stonewall (c3-d4-e3-f4 clamp): locks the light squares around e5 while leaving dark-square weaknesses (especially e4/e5) to manage.'),
    withSide: {
      attack: tk('Plant a knight deeply on e5 backed by f4, transfer the queen and rooks to the kingside (Qh3, Rf3-h3 or g4-g5), and ignore passive queenside play.'),
      defense: tk('Hold back enemy counterplay on the dark-square e4 hole by keeping c3/d4 solid and either trading off your bad light-squared bishop or activating it via Ba3/Bh4.'),
      motifs: ['Ne5 outpost', 'Rf3-h3 / g4', 'c3-d4-e3-f4'],
    },
    againstSide: {
      attack: tk('Trade off the opponent’s good bishop, sink a knight into the weak e4 square, and open the c-file on the queenside where the Stonewall has zero defenders.'),
      defense: tk('Prevent the e5 knight from staying unchallenged and blunt the h3-g7 rook-lift attack with timely ...h6/...Nh7/...f5 setups.'),
      motifs: ['Occupy e4', 'Trade good B', 'Open c-file'],
    },
  },
  'advance-chain': {
    note: tk('Closed Advance Chain (d4-e5 vs d5-e6/c6): battle between kingside space attack and striking the d4 base of the pawn chain.'),
    withSide: {
      attack: tk('Use the e5 space clamp to shut defenders out of f6, advance f4-f5 or h4-h5 on the kingside, and coordinate pieces toward g7/h7.'),
      defense: tk('Fortify the base of the pawn chain at d4 (c3, Nf3, Be2/Bd3) before starting any flank attack—if d4 falls, e5 collapses too.'),
      motifs: ['Defend d4 base', 'h4-h5 / f4-f5', 'Clamp on e5'],
    },
    againstSide: {
      attack: tk('Strike the d4 base repeatedly with ...c5, ...Nc6, ...Qb6, and add ...f6 to break apart the e5 spearhead and open the f-file.'),
      defense: tk('Activate or trade off the hemmed-in light-squared bishop (...Bf5/...Bg4 or ...Ba6) and guard g7/h7 before castling into an attack.'),
      motifs: ['Hit d4 (...c5)', '...Qb6 + ...Nc6', '...f6 break'],
    },
  },
  'kid-chain': {
    note: tk("King's Indian Pawn Chain (d5-e4 vs d6-e5): classic opposite-wing race where Queenside breakthrough competes directly with a Kingside mate storm."),
    withSide: {
      attack: tk('Break on the queenside with c4-c5, b4, Rac1, and c5xd6 (or c5-c6) to dominate the c-file and invade c7/a7 as fast as possible.'),
      defense: tk('Slow down ...f5-f4 and ...g5-g4 using f3/Be3-f2, Ne1-d3 defense of e4/g2, and timely g4 lockdowns only if the queenside counter-attack stays faster.'),
      motifs: ['c4-c5 + b4', 'Rac1 → c7', 'f3 + Be3-f2'],
    },
    againstSide: {
      attack: tk('Lock the center and unleash an all-out kingside pawn avalanche with ...f5, ...g5, ...Rf7-g7 and ...Nf6-h5-f4 (even sacrificing ...Bxh3).'),
      defense: tk('Slow the queenside c5 penetration with ...a5 or ...b6/...c5 without handing over dark-square entry points on b6/c7.'),
      motifs: ['...f5-f4 + ...g5', '...Nh5-f4', '...Rf7-g7'],
    },
  },
  benoni: {
    note: tk('Benoni Structure (d5 vs c5+e6): sharp imbalance between Central e4-e5 breaks and the 3-vs-2 Queenside pawn majority.'),
    withSide: {
      attack: tk('Press the center with f4 and e4-e5 to open the central e/d files and overwhelm the backward d6 pawn before the queenside moves.'),
      defense: tk('Restrain ...b5 with a4 and keep the f8/g7 bishop’s long h8-a1 diagonal blocked or challenged with Nf3-d2-c4.'),
      motifs: ['e4-e5 break', 'a4 stops ...b5', 'Nc4 → d6'],
    },
    againstSide: {
      attack: tk('Push the 3-vs-2 queenside majority (...a6, ...b5, ...c4) alongside long-diagonal g7 pressure and ...Re8 targeting e4.'),
      defense: tk('Cover the weak d6 square with ...Na6-c7/...Nd7-e5 and avoid letting e4-e5 crash open the position while underdeveloped.'),
      motifs: ['...a6 + ...b5', 'g7 → a1 diag', 'Guard d6'],
    },
  },
  'big-center': {
    note: tk('Broad Center (d4+e4 vs queenside majority): space and passed-pawn potential compete against piece pressure on d4 and the queenside 2-vs-1 endgame.'),
    withSide: {
      attack: tk('Keep the d4+e4 duo mobile, advance d4-d5 at a dynamic moment to cramp enemy pieces, and attack on the kingside with active piece coordination.'),
      defense: tk('Reinforce d4 against ...c5 and ...Bg7; do not push d5 carelessly if it gives up the dark e5/c5 squares and leaves d5 isolated.'),
      motifs: ['d4-d5 push', 'Keep c/e files', 'Avoid dark holes'],
    },
    againstSide: {
      attack: tk('Attack d4 relentlessly with ...c5, ...Nc6, ...Bg4/...Bg7 and target the queenside 2-vs-1 pawn majority (a/b pawns) for an outside passed pawn.'),
      defense: tk('Maintain counter-pressure on d4/c3 so the big center cannot steamroll straight into e5 or d5 with tempo.'),
      motifs: ['Hit d4 (...c5)', 'Q-side majority', 'Simplify → EG'],
    },
  },
  'sicilian-scheveningen': {
    note: tk('Scheveningen Small Center (d6+e6): flexible central shield trading space for dynamic c-file counterplay and timed ...d5/...e5 breaks.'),
    withSide: {
      attack: tk('Target the kingside via Be3/g4/h4 (Keres Attack) or f4-f5 / Be2-Bf3 piece pressure while clamping ...d5.'),
      defense: tk('Guard e4 and the semi-open c-file against sudden tactical ...d5 or ...Nxe4/...d5 equalizers.'),
      motifs: ['g4-h4 / f4-f5', 'Stop ...d5!', 'Guard c-file'],
    },
    againstSide: {
      attack: tk('Expand on the queenside with ...a6, ...b5, ...Bb7, place rooks on c8/d8, and strike back with ...d5 or ...e5 when pieces are coordinated.'),
      defense: tk('Keep d5/d6 protected with ...Nbd7/...Qc7/...Be7 and check kingside flank storms (...h6 when needed).'),
      motifs: ['...a6 + ...b5', '...Rc8 → c2/c4', '...d5 / ...e5'],
    },
  },
  'sicilian-najdorf': {
    note: tk('Sicilian e5 Complex (d6+e5): concedes a backward d6 pawn and d5 hole in exchange for central control of d4 and active f4/c5 counterplay.'),
    withSide: {
      attack: tk('Seize and occupy the weak d5 outpost with a knight (Nd5 / Bg5xf6), combine with f3/c4 bind or f4 kingside aggression, and pressure backward d6.'),
      defense: tk('Prevent ...d5 at all costs; guard e4 and queenside squares from ...b5 and ...Qb6.'),
      motifs: ['Occupy d5 hole', 'Bg5xf6 → Nd5', 'Hit backward d6'],
    },
    againstSide: {
      attack: tk('Contest d5 with ...Be6/...Ne7/...Nxd5 or launch ...f5 kingside play and ...b5 queenside expansion to distract White from d6.'),
      defense: tk('Cover d6 with ...Be7/...Qb6 and time the freeing ...d5 pawn break to wipe out all dark-square weaknesses at once.'),
      motifs: ['...Be6 control d5', 'Protect d6', 'Freeing ...d5!'],
    },
  },
  'sicilian-dragon': {
    note: tk('Sicilian Dragon (fianchetto g7 vs Yugoslav castling): sharpest mutual race down opposite flanks.'),
    withSide: {
      attack: tk('Castle long (0-0-0) and storm with Be3, f3, Qd2, Bh6 (to trade the Dragon bishop), and h4-h5 ripping open the h-file.'),
      defense: tk('Prevent the ...Rxc3 exchange sacrifice on c3 (Kb1, a3) and shield the b2/a2 pawns from the h8-a1 diagonal.'),
      motifs: ['0-0-0 + h4-h5', 'Bh6 trade Bg7', 'Kb1 guard c3'],
    },
    againstSide: {
      attack: tk('Unleash the g7 bishop down h8-a1, push ...b5-...b4 / ...Qa5, and look for the classic ...Rxc3 exchange sacrifice to smash White’s king shelter.'),
      defense: tk('Use ...h5 to slow h4-h5 (if timed right) and generate direct threats against c3/a2 before White’s h-file attack lands.'),
      motifs: ['...Rc8 + ...Rxc3!', 'Bg7 → a1 diag', '...b5-...b4'],
    },
  },
  'closed-e4e5': {
    note: tk('Closed e4/e5 Center: slow maneuvering game centered around preparing d3-d4 (or f4) vs counterplay against e4 with ...d5/...c5.'),
    withSide: {
      attack: tk('Complete c3-d3/d4, reroute Nb1-d2-f1-g3 toward f5/h5, and open the center or attack f7/h7 once fully mobilized.'),
      defense: tk('Overprotect e4 with Re1/Bc2 before breaking in the center so ...d5 cannot equalize cleanly.'),
      motifs: ['c3 + d4', 'Nd2-f1-g3', 'Re1 + Bc2'],
    },
    againstSide: {
      attack: tk('Challenge the center with timed ...d5, expand on the queenside with ...Na5-...c5, or create kingside counter-chances with ...f5.'),
      defense: tk('Keep the e5 strongpoint solid (...d6, ...Re8, ...Bf8-g7 or ...Be7) and coordinate knights toward d4/f4.'),
      motifs: ['Keep e5 solid', '...Na5 + ...c5', '...d5 break'],
    },
  },
};

interface CuratedConceptEntry {
  match: (eco: string, nameLower: string) => boolean;
  title: string;
  typicalStructure: string;
  structureNote: string;
  white: SideConcept;
  black: SideConcept;
}

const CURATED_CONCEPTS: CuratedConceptEntry[] = [
  {
    match: (_, n) => n.includes('najdorf'),
    title: 'Sicilian Defense: Najdorf',
    typicalStructure: tk('Scheveningen (...e6) or Boleslavsky (...e5) structure'),
    structureNote: tk('White attacks down the center/kingside while targeting d5/d6; Black fights for queenside ...b5 counterplay and the freeing ...d5 break.'),
    white: {
      attack: tk('Against 6.Bg5 or 6.Be3 (English Attack: f3, Qd2, 0-0-0, g4-h4), storm the kingside or play Be2 + f4 targeting backward d6 and the d5 outpost.'),
      defense: tk('Protect the semi-open c-file and e4 pawn (Kb1, a3) against ...Rc8, ...b5, and tactical ...d5/...Nxe4 breaks.'),
      motifs: ['f3-Be3-Qd2-g4', 'Bg5 + f4', 'Control d5 hole'],
    },
    black: {
      attack: tk('Expand on the queenside with ...e5/...e6, ...b5, ...Bb7, ...Nbd7-c5/b6, and use ...Rc8 + ...Rxc3 or ...d5 breaks against e4.'),
      defense: tk('Shield d6 and e6/f7 against sacrifice motifs on d5/e6, and time ...h6 or ...b4 to deflect White’s pieces before the kingside storm peaks.'),
      motifs: ['...a6 + ...b5', '...Bb7 + ...Rc8', 'Break ...d5'],
    },
  },
  {
    match: (_, n) => n.includes('dragon'),
    title: 'Sicilian Defense: Dragon',
    typicalStructure: tk('Dragon structure (g7 fianchetto vs Yugoslav 0-0-0)'),
    structureNote: tk('Acute opposite-side castling race where tempi and dark-square control around g7 and c3 decide the game.'),
    white: {
      attack: tk('Execute the Yugoslav Attack (Be3, f3, Qd2, 0-0-0, Bc4-b3, Bh6, h4-h5) to eliminate the g7 bishop and crash down the h-file.'),
      defense: tk('Tuck the king to b1, guard c3 against ...Rxc3, and keep the long h8-a1 diagonal blocked before queenside threats break through.'),
      motifs: ['Be3-f3-Qd2-h4', 'Bh6 (trade Bg7)', 'Kb1 guard c3'],
    },
    black: {
      attack: tk('Press down the h8-a1 diagonal with Bg7, open the c-file (...Rc8), push ...b5-...b4, and look for the thematic ...Rxc3 exchange sacrifice.'),
      defense: tk('Slow down White’s kingside pawn storm with ...h5 (when tactically sound) or trade active attackers with ...Qa5/...Ne5-c4.'),
      motifs: ['...Rxc3!', 'Bg7 → a1 diag', '...Nc4 / ...b5'],
    },
  },
  {
    match: (_, n) => n.includes('sveshnikov') || n.includes('kalashnikov'),
    title: 'Sicilian Defense: Sveshnikov / Kalashnikov',
    typicalStructure: tk('Boleslavsky hole (d6+e5 vs d5 outpost)'),
    structureNote: tk('Black accepts a backward d6 pawn and weak d5 square to kick White’s knights back and seize active bishop-pair + f5 play.'),
    white: {
      attack: tk('Plant pieces on the d5 hole (Bg5xf6, Nc3-d5), play c3/c4 to fix d6 and lock down the queenside, and exploit Black’s damaged kingside pawns.'),
      defense: tk('Neutralize Black’s bishop pair and prevent freeing ...f5 or ...d5 breaks from seizing the initiative.'),
      motifs: ['Bg5xf6 → Nd5', 'c2-c3 / a4', 'Fix backward d6'],
    },
    black: {
      attack: tk('Drive away f5/d5 knights with ...Ne7, deploy the bishop pair (...Bg5 / ...f5), and attack the kingside with ...f5-f4 and ...b5.'),
      defense: tk('Protect d6 with ...Be7/...d6 and eliminate White’s entrenched d5 knight via ...Nxd5 or ...Ne7.'),
      motifs: ['...f5 + ...Bg5', '...Ne7 contest d5', '...a6 + ...b5'],
    },
  },
  {
    match: (_, n) => n.includes('alapin'),
    title: 'Sicilian Defense: Alapin',
    typicalStructure: tk('Isolated Queen Pawn (IQP) or e4/c3 central pair'),
    structureNote: tk('Frequently transposes into IQP battles after ...d5 exd5 Qxd5/Nxd5, or closed e5 French/Advance structures.'),
    white: {
      attack: tk('Establish a classic e4+d4 central duo, exploit a tempo-gaining Nc3/Nf3 if Black took on d5 with the queen, and attack the kingside if an IQP arises.'),
      defense: tk('Protect d4 cleanly with Nf3, Be2/Bd3, and Bc2 without letting ...c5/...Bg4 force awkward concessions.'),
      motifs: ['e4+d4 center', 'Nf3-Bd3-0-0', 'Play with/vs IQP'],
    },
    black: {
      attack: tk('Challenge the center immediately with 2...Nf6 or 2...d5; in IQP lines, blockade d4 with ...Nc6/...Be7/...Nb6-d5 and pile pressure onto d4.'),
      defense: tk('Retreat the early queen cleanly (...Qa5/...Qd6 or ...Qd8) and avoid falling behind in kingside development.'),
      motifs: ['2...d5 / 2...Nf6', 'Press d4', 'Blockade d4/d5'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('B2') || eco.startsWith('B3') || eco.startsWith('B4') || eco.startsWith('B5') || eco.startsWith('B6') || eco.startsWith('B7') || eco.startsWith('B8') || eco.startsWith('B9') || n.includes('sicilian'),
    title: 'Sicilian Defense',
    typicalStructure: tk('Asymmetric Open/Closed Sicilian (c-file vs kingside)'),
    structureNote: tk('Black owns the semi-open c-file and extra central pawn; White leverages a lead in development and central/kingside space.'),
    white: {
      attack: tk('Use faster development and space with Be3/f3 or Bc4/f4-f5 to strike the kingside and central d5/e6 squares before Black finishes counterplay.'),
      defense: tk('Keep e4 anchored, guard the semi-open c-file (Kb1/Rc1), and stop ...d5 equalization unless tactically favorable.'),
      motifs: ['f4-f5 / g4-h4', 'Control d5', 'Block ...d5'],
    },
    black: {
      attack: tk('Generate c-file counterplay with ...Rc8, ...a6-...b5, ...Nc6-e5/a5, and aim for the central freeing ...d5 break.'),
      defense: tk('Guard d5/d6 dark squares and castle kingside safely before White sacrifices on e6 or d5.'),
      motifs: ['...Rc8 → c2/c4', '...a6 + ...b5', '...d5 break'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('B1') || n.includes('caro-kann'),
    title: 'Caro-Kann Defense',
    typicalStructure: tk('Advance Chain (e5 vs c6-d5-e6) or Exchange Carlsbad'),
    structureNote: tk('Advance lines mirror French chains but Black keeps the c8 bishop outside; Exchange lines create reversed Carlsbad or IQP structures.'),
    white: {
      attack: tk('In the Advance, claim space with e5 and press h4-h5 + c3-d4 vs Black’s kingside; in the Exchange/Classical, play c4/Ne5/h4 or Carlsbad kingside/central plans.'),
      defense: tk('Reinforce the d4 base against ...c5 and ...Qb6 without overextending c/d pawns into weak targets.'),
      motifs: ['h4-h5 clamp', 'Hold d4 base', 'Ng5/Be3 vs Bf5'],
    },
    black: {
      attack: tk('Develop the c8 bishop actively (...Bf5/...Bg4) BEFORE ...e6, then undermine White’s center with the double pawn break ...c5 and ...f6 (in Advance) or Minority Attack (Exchange).'),
      defense: tk('Maintain a rock-solid c6-d5-e6 triangle and prevent tactical h4-h5 / Nxe6 sacrifices while developing the b8 knight.'),
      motifs: ['...Bf5 before ...e6', '...c5 hit d4', 'Solid c6-d5-e6'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('C0') || eco.startsWith('C1') || n.includes('french'),
    title: 'French Defense',
    typicalStructure: tk('French Pawn Chain (d4-e5 vs d5-e6)'),
    structureNote: tk('White drives kingside play behind e5 space; Black systematically demolishes White’s d4 chain base with ...c5, ...Nc6, and ...f6.'),
    white: {
      attack: tk('Maintain the e5 spearhead (limiting Nf6) and attack g7/h7 directly with Qg4, Bd3, h4-h5, and f4-f5.'),
      defense: tk('Support d4 solidly with c3, Nf3, and Be2; avoid allowing ...cxd4 cxd4 ...Qb6 ...Nc6 to collapse the chain base.'),
      motifs: ['Qg4 + Bd3', 'f4-f5 / h4-h5', 'c3 holds d4'],
    },
    black: {
      attack: tk('Pile onto d4 immediately with ...c5, ...Nc6, ...Qb6, and add ...f6 to crack the e5 tip; exploit weak dark squares (e.g. a6-f1 diagonal) with ...Ba6.'),
      defense: tk('Defend g7/h7 carefully after 0-0 (or tuck king to h8/queenside) and seek a trade or outpost for the restricted c8 bishop.'),
      motifs: ['...c5 + ...Qb6', '...f6 hits e5', '...Ba6 / ...Bd7-e8'],
    },
  },
  {
    match: (_, n) => n.includes('vienna'),
    title: 'Vienna Game',
    typicalStructure: tk('Open e4/e5 or King’s Gambit-style f4 Attack'),
    structureNote: tk('Nc3 guards e4 cleanly so White can play f4 (gambit/attack) without allowing ...Qh4+ checks against an exposed kingside.'),
    white: {
      attack: tk('Push f4 (Vienna Gambit) to open the f-file after 0-0 and d4, or play Bc4 + d3 + f4/Qg4/Qh5 piling onto f7 and g7.'),
      defense: tk('Answer the thematic central counter ...d5 without weakening e4 or leaving the e1 king exposed down an open e-file.'),
      motifs: ['f2-f4 → f-file', 'Bc4 + Qg4/Qh5', 'd4 central seize'],
    },
    black: {
      attack: tk('Strike the center directly with ...d5 (never passively accepting exf4+...g5? in the main Vienna Gambit), challenge f4 with ...Bc5/...Nc6, and hit White’s c3/e4 dark squares.'),
      defense: tk('Reinforce e5/f7 cleanly (...Nf6, ...Bb4/...Be7, ...d6) and dodge early Bxf7+ / Nxe5 tactical forks.'),
      motifs: ['Central ...d5!', '...Bb4 / ...Bc5', 'Open e-file check'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('C5') || n.includes('italian') || n.includes('giuoco'),
    title: 'Italian Game',
    typicalStructure: tk('Closed e4/e5 Center (c3-d3) or Central d4 Tension'),
    structureNote: tk('Quiet Giuoco Pianissimo lines pivot on slow c3-d3 + Nb1-d2-f1-g3 maneuvers and f7 pressure; open lines battle quickly over d4 and e4.'),
    white: {
      attack: tk('Play c3, d3/d4, route Nb1-d2-f1-g3 onto f5/h5, and slice down the a2-g8 diagonal with Bc4/Bb3 against f7.'),
      defense: tk('Create a retreat square (a4/a3) against ...Na5 chasing the c4 bishop, and keep e4 defended cleanly when Black breaks with ...d5.'),
      motifs: ['c3 + d3/d4', 'Nd2-f1-g3', 'Bc2/Bb3 → f7'],
    },
    black: {
      attack: tk('Counter in the center with timed ...d5, seize queenside space with ...a5/...b5 to drive back White’s bishop, or hunt f2 with ...Bc5/...Ng4.'),
      defense: tk('Tuck the e5 pawn behind ...d6, neutralize the a2-g8 diagonal with ...Be6 trades or ...Be7, and castle short smoothly.'),
      motifs: ['...d5 counter', '...a5 / ...Na5', '...d6 + ...Be6'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('C6') || eco.startsWith('C7') || eco.startsWith('C8') || eco.startsWith('C9') || n.includes('ruy lopez') || n.includes('spanish'),
    title: 'Ruy Lopez',
    typicalStructure: tk('Closed Spanish Center (e4/d4 vs e5/d6) or Marshall / Berlin'),
    structureNote: tk('White builds long-term pressure against e5 and the kingside with c3-d4 and Nd2-f1-g3; Black fights back via ...c5, ...d5, or queenside expansion.'),
    white: {
      attack: tk('Construct the classic c3 + d4 pawn center, maneuver Nb1-d2-f1-g3-f5, press on the kingside with h3/g4 or open the center with dxe5/axb5.'),
      defense: tk('Blunt Black’s ...Na5-...c5 counterplay on the queenside (Bc2, a4), hold e4 with Re1, and survive tactical Marshall ...d5 sacrifices safely.'),
      motifs: ['c3 + d4', 'Re1 + Bc2', 'Nd2-f1-g3-f5'],
    },
    black: {
      attack: tk('Generate c-file and queenside play via ...Na5-...c5 (Chigorin) or ...Nb8-d7-...c5 (Breyer), OR gambit with ...d5! (Marshall Attack) down the kingside.'),
      defense: tk('Hold the e5 strongpoint firmly (...d6, ...Re8, ...Bf8, ...g6) or liquidate straight into a rock-solid Berlin endgame.'),
      motifs: ['...Na5 + ...c5', 'Hold e5 / ...d5!', 'Breyer ...Nd7-c5'],
    },
  },
  {
    match: (_, n) => n.includes('scotch'),
    title: 'Scotch Game',
    typicalStructure: tk('Open Center (e4 vs 3-vs-2 kingside vs queenside)'),
    structureNote: tk('With d4 traded early on move 3, open diagonals create fast piece activity: White boasts a kingside 4-vs-3 majority while Black counters dynamically.'),
    white: {
      attack: tk('Use open central space after Nxc6/Nxd4, deploy bishops actively (Be3/Bc4), castle kingside or queenside quickly, and advance the 4-vs-3 kingside pawns (f4-f5/e5).'),
      defense: tk('Avoid tactical traps along the e-file or against c3/e4 before the king castles out of the center.'),
      motifs: ['e4-e5 space', 'Qf3/Be3 rapid dev', '4v3 K-side maj'],
    },
    black: {
      attack: tk('Develop rapidly with ...Bc5, ...Qf6, ...Nf6-e5 or ...Bb4 pinning c3, targeting d4/e4 before White consolidates.'),
      defense: tk('Compensate for the doubled c6 pawns (if Nxc6 bxc6) with open b/d files and active piece play toward c5/e5.'),
      motifs: ['...Bc5 + ...Qf6', 'Hit e4/c3', 'Open b/d files'],
    },
  },
  {
    match: (_, n) => n.includes('london'),
    title: 'London System',
    typicalStructure: tk('Reverse Slav / Pyramid (c3-d4-e3) or e5 Kingside Bind'),
    structureNote: tk('Solid c3-d4-e3 pyramid shields the d4 center while freeing a bishop on f4/g3 and planting an e5 knight.'),
    white: {
      attack: tk('Anchor a strong knight on e5 backed by f4 and Bd3/Ndf3, then launch a kingside pawn storm (h4-h5, g4, or lifting Rf3-h3) or break centrally with e4.'),
      defense: tk('Protect the b2 pawn (Qb3/c3) when Black plays ...Qb6, and answer early ...c5 or ...Bd6 bishop challenges with Bg3 (keeping the h2-b8 diagonal).'),
      motifs: ['Ne5 outpost', 'h4-h5 + Bd3', 'e3-e4 break'],
    },
    black: {
      attack: tk('Challenge d4 immediately with ...c5, ...Nc6, and ...Qb6 hitting b2+d4; challenge the f4 bishop directly with ...Bd6 or push ...e5 in Queen’s-Indian/KID setups.'),
      defense: tk('Prevent White’s knight from squatting permanently on e5 by preparing ...f6/...Nxe5 or keeping dark squares tightly guarded.'),
      motifs: ['...c5 + ...Qb6', 'Hit b2 & d4', '...Bd6 challenge'],
    },
  },
  {
    match: (_, n) => n.includes('slav') || n.includes('semi-slav'),
    title: 'Slav / Semi-Slav Defense',
    typicalStructure: tk('Slav Triangle (c6-d5) or Meran/Anti-Moscow Tension'),
    structureNote: tk('Black reinforces d5 with c6 (never shutting in the c8 bishop early) and eyes ...dxc4 + ...b5 or dynamic ...c5/...e5 breaks.'),
    white: {
      attack: tk('Fight for the central e3-e4 push (Qc2, Bd3, e4), restrain queenside expansion with a2-a4 (or take a3), and target weak dark squares along the c-file.'),
      defense: tk('Do not concede ...dxc4 followed by ...b5 comfortably without gaining full central e4 control in return.'),
      motifs: ['e3-e4 push', 'a4 stops ...b5', 'Rc1 → c-file'],
    },
    black: {
      attack: tk('Capture ...dxc4 and defend with ...b5 (or ...a6 + ...b5 in Meran) to expand on the queenside, then unleash ...c5 or ...e5 against White’s center.'),
      defense: tk('Keep d5 anchored with c6 and develop the light-squared c8 bishop (...Bf5/...Bg4) outside the chain—or hold tight with ...b7-b6/...Bb7 in Semi-Slav.'),
      motifs: ['...Bf5 outside', '...dxc4 + ...b5', '...c5 / ...e5'],
    },
  },
  {
    match: (eco, n) => n.includes("queen's gambit accepted") || /^D2[0-9]/.test(eco),
    title: "Queen's Gambit Accepted",
    typicalStructure: tk('Open Center / Isolated Queen Pawn (IQP) after ...c5'),
    structureNote: tk('Black surrenders the center temporarily to activate all pieces freely, frequently creating open IQP positions after ...c5 and ...Nc6.'),
    white: {
      attack: tk('Seize central control (e4, Nf3, Bxc4, Qe2, Rd1), push e4-e5 or d4-d5 against delayed castling, and play classic IQP kingside/central initiatives.'),
      defense: tk('Guard d4 cleanly against ...c5 + ...Nc6 + ...Bg4 counterplay and avoid dropping tempo recovering c4.'),
      motifs: ['e4 + Bxc4', 'Qe2 + Rd1', 'd4-d5 / e4-e5'],
    },
    black: {
      attack: tk('Do not cling greedily to the c4 pawn—develop rapidly and strike back with ...c5, ...a6-...b5, ...Bb7 and blockade d4/d5.'),
      defense: tk('Complete kingside development and castle quickly before White’s central e4+d4 pawns crash open the e-file.'),
      motifs: ['...c5 counter', '...a6 + ...b5', 'Blockade d5'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('D3') || eco.startsWith('D4') || eco.startsWith('D5') || eco.startsWith('D6') || n.includes("queen's gambit"),
    title: "Queen's Gambit Declined",
    typicalStructure: tk('Carlsbad structure (cxd5 exd5) or Closed ...c5/...e5 Battle'),
    structureNote: tk('Often enters the Carlsbad pawn structure after cxd5 exd5: White attacks the c6 minority (b4-b5) or pushes e4; Black counterattacks on the kingside (...Ne4, ...f5).'),
    white: {
      attack: tk('In Carlsbad lines (after cxd5 exd5), run the Minority Attack (Rb1, a3, b4-b5 → bxc6 leaving c6 backward) OR castle short and push central break Nge2 + f3 + e4; against closed QGD, target c6/d5 via Rc1/Qa4 or Bg5xf6.'),
      defense: tk('Stop ...Ne4 outpost jumps, keep d4/c4 well supported before Black frees the game with ...c5 or ...e5, and manage the e4 square cleanly.'),
      motifs: ['Rb1 + b4-b5', 'Nge2 + f3-e4', 'Bg5 + Rc1'],
    },
    black: {
      attack: tk('Counter White’s Minority Attack with kingside play (...Ne4, ...f5, ...Rf6-h6 or ...Nf8-g6), or anchor ...a6/...b5 + ...Nb6-c4; strike back in closed lines using timed ...c5 or ...e5 breaks.'),
      defense: tk('Activate the hemmed-in c8 bishop (...Bf5, ...Bg4, or ...b6-...Bb7 after freeing ...c5) and never defend c6 passively down the open c-file.'),
      motifs: ['...Ne4 + ...f5', '...Nf8-g6', '...c5 / ...e5 break'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('E6') || eco.startsWith('E7') || eco.startsWith('E8') || eco.startsWith('E9') || n.includes("king's indian"),
    title: "King's Indian Defense",
    typicalStructure: tk("King's Indian Pawn Chain (d5-e4 vs d6-e5)"),
    structureNote: tk('Locked center triggers an explosive opposite-wing race: White breaks through on the queenside while Black launches a sacrificial kingside mate storm.'),
    white: {
      attack: tk('Open the queenside fast with c4-c5, b4, Rac1, and c5xd6 (or c5-c6) to penetrate c7/a7 before Black’s kingside storm breaks through.'),
      defense: tk('Reinforce the e4/g2/h2 defenses (f3, Be3-f2, Ne1-d3, Rc1-c2) so ...f5-f4 and ...g5-g4 sacrifices do not crack the king.'),
      motifs: ['c4-c5 + b4', 'Rac1 → c7', 'f3 + Be3-f2'],
    },
    black: {
      attack: tk('Lock the center (...e5) and launch the kingside avalanche with ...f5, ...g5, ...Rf7-g7, ...Nf6-h5-f4 and ...g5-g4 / ...Bxh3 sacrifices.'),
      defense: tk('Slow down White’s c5 breakthrough with ...a5 or ...b6/...c5 without conceding soft b6/c7/d6 entry points too cheaply.'),
      motifs: ['...f5-f4 + ...g5', '...Nh5-f4', '...Rf7-g7'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('E2') || eco.startsWith('E3') || eco.startsWith('E4') || eco.startsWith('E5') || n.includes('nimzo'),
    title: 'Nimzo-Indian Defense',
    typicalStructure: tk('Doubled c3/c4 Blockade vs Central e4+f3 Steamroller'),
    structureNote: tk('Black trades the dark-squared bishop on c3 to damage White’s pawns and blockade c4, while White banks on the bishop pair and e4-f3 central build.'),
    white: {
      attack: tk('Unleash the bishop pair by expanding centrally with f3, e4, and Bd3/Ne2-g3 to crack open the kingside before the doubled c-pawns become static targets.'),
      defense: tk('Protect the doubled c3/c4 pawns (Qc2/Ba3/Ne2-c1) so Black cannot lock down c4 and leave them stranded in the endgame.'),
      motifs: ['f3 + e4 center', 'Bishop pair', 'Ne2-g3 → K-side'],
    },
    black: {
      attack: tk('Lock down White’s c4 pawn on the dark squares (...c5, ...Nc6, ...b6, ...Ba6, ...Na5 hitting c4) and attack e4/d4 with ...f5 or central ...d5/...e5.'),
      defense: tk('Keep the center from opening explosively via ...d5 or ...c5 breaks before White’s two bishops cut across the board.'),
      motifs: ['...c5 + ...Ba6-Na5', 'Blockade c4', 'Control e4'],
    },
  },
  {
    match: (eco, n) => (eco.startsWith('E1') && !eco.startsWith('E10')) || n.includes("queen's indian"),
    title: "Queen's Indian Defense",
    typicalStructure: tk('Hedgehog / Central e4 Control (...b6 + ...Bb7)'),
    structureNote: tk('Black fianchettoes on b7 to fight over e4 and frequently reaches flexible Hedgehog or Hanging-Pawn structures.'),
    white: {
      attack: tk('Control e4 and advance d4-d5 at the right moment (g3-Bg2 + Nc3 + Qc2/Rd1), or claim space on the c/d files if hanging pawns form.'),
      defense: tk('Keep the long a8-h1 diagonal contested with g3-Bg2 and watch out for ...c5/...d5 counter-strikes against c4 and d4.'),
      motifs: ['g3 + Bg2', 'Contest e4', 'Timed d4-d5'],
    },
    black: {
      attack: tk('Plant pieces on e4 (...Ne4, ...Bb7, ...f5) and prepare the thematic ...c5 or ...d5 breaks to challenge White’s central bind.'),
      defense: tk('Maintain dark-square harmony along the a8-h1 diagonal without letting White roll forward with d4-d5 + e4.'),
      motifs: ['...b6-Bb7 → e4', '...Ne4 + ...f5', '...c5 / ...d5'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('D7') || eco.startsWith('D8') || eco.startsWith('D9') || n.includes('grünfeld') || n.includes('grunfeld'),
    title: 'Grünfeld Defense',
    typicalStructure: tk('Big Center (d4+e4 vs g7 fianchetto & Q-side majority)'),
    structureNote: tk('White builds a huge pawn center while Black targets d4 from every angle and fights for a winning 2-vs-1 queenside endgame.'),
    white: {
      attack: tk('Maintain the d4+e4 pawn mass, neutralize ...Bg7 with Be3/Bc4 or Rb1, push d4-d5/e4-e5 at peak coordination, and launch h4-h5 against the king.'),
      defense: tk('Keep d4 backed against ...c5, ...Nc6, and ...Bg4 pins—a crumbling center turns straight into a weak endgame.'),
      motifs: ['Hold e4+d4', 'd4-d5 space', 'Be3 + Qd2'],
    },
    black: {
      attack: tk('Blast at d4 with ...c5, ...Nc6, ...Bg4, ...Qa5 and ...Bg7; trade pieces toward an endgame where your queenside 2-vs-1 pawn majority creates a passed pawn.'),
      defense: tk('Prevent White’s d4-d5 or h4-h5 pawns from cramping the fianchetto king before central trades occur.'),
      motifs: ['Hit d4 (...c5)', 'Bg7 → a1 pressure', '2v1 Q-side EG'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('E0') || n.includes('catalan'),
    title: 'Catalan Opening',
    typicalStructure: tk('Catalan Diagonal (g2 pressure vs solid d5/c6)'),
    structureNote: tk('White’s monster g2 bishop exerts permanent pressure across the h1-a8 diagonal, squeezing Black’s queenside dark squares.'),
    white: {
      attack: tk('Slice down the h1-a8 diagonal with Bg2, recover c4 actively (Qa4/Ne5/Qc2) without losing tempi, and crack open the queenside with a4-b4 or central e4.'),
      defense: tk('Keep the g2 bishop unchallenged (avoid cheap trades) and prevent Black from clinging permanently to the gambited c4 pawn.'),
      motifs: ['Bg2 → a8 diag', 'Qa4 / Ne5 → c4', 'a4 + e4'],
    },
    black: {
      attack: tk('Counter in the center with ...c5/...Nc6, challenge b2 with ...Qa5/...Bb7, or push ...dxc4 + ...b5 + ...Bb7 when tactically sound.'),
      defense: tk('Blunt the g2 bishop behind solid ...c6 + ...d5 (or return c4 for smooth piece development with ...Bd7-c6 and ...Be7).'),
      motifs: ['Blunt Bg2 (...c6)', 'Trade ...Bc6', '...c5 break'],
    },
  },
  {
    match: (eco, n) => eco.startsWith('A1') || eco.startsWith('A2') || eco.startsWith('A3') || n.includes('english'),
    title: 'English Opening',
    typicalStructure: tk('Reversed Sicilian / Symmetrical c4+g3 Setup'),
    structureNote: tk('Flexible flank structure frequently producing reversed Dragon/Maroczy queenside play (Rb1-b4-b5) or central d4 breaks.'),
    white: {
      attack: tk('Pair g3-Bg2 with queenside expansion (Rb1, a3, b4-b5), pressure b7/c6 down the h1-a8 diagonal, or transpose cleanly into central d4/e4 plans.'),
      defense: tk('Guard the d4 square against entrenched knights (after ...e5) and check early ...h5/...f5 kingside attacks.'),
      motifs: ['g3 + Bg2', 'Rb1 + b4-b5', 'Control d5/d4'],
    },
    black: {
      attack: tk('In reversed Sicilian (...e5), attack the kingside with ...f5, ...Nf6, ...Bc5/...Bb4 and plant on d4; in symmetrical setups, strike centrally with ...d5.'),
      defense: tk('Keep the queenside from buckling under Rb1 + b4-b5 and contest the long h1-a8 diagonal.'),
      motifs: ['...e5 + ...f5', 'Target d4', '...d5 break'],
    },
  },
  {
    match: (eco, n) => eco === 'B01' || n.includes('scandinavian'),
    title: 'Scandinavian Defense',
    typicalStructure: tk('Caro-like c6-e6 Shell (after 3...Qa5/Qd6) or Semi-Open d-file'),
    structureNote: tk('Black trades the d5 pawn early to build a solid c6-e6 structure while catching up on development after the early queen sortie.'),
    white: {
      attack: tk('Win free tempi on Black’s early queen (Nc3, Nf3, d4, Bd2/Ne5), occupy central outposts, and launch rapid kingside threats before Black consolidates.'),
      defense: tk('Support d4 solidly (c3, Bd2, Nf3) against concentrated ...Nc6, ...Bg4, and ...0-0-0 queenside-castling pressure.'),
      motifs: ['Tempi vs Q', 'd4 + c4 / Ne5', 'Rapid dev edge'],
    },
    black: {
      attack: tk('Castle long (...0-0-0) cleanly in Qa5 lines and pile pressure onto d4 with ...Nc6, ...Bg4, and ...e5 or launch ...h5/...g5 attacks.'),
      defense: tk('Tuck the queen cleanly on a5/d6/d8 behind a rigid ...c6 + ...e6 light-square wall to stay tactically bulletproof.'),
      motifs: ['Solid ...c6 + ...e6', '...0-0-0 + ...Bg4', 'Pressure d4'],
    },
  },
  {
    match: (eco, n) => eco === 'B06' || eco.startsWith('B07') || eco.startsWith('B08') || eco.startsWith('B09') || n.includes('pirc') || n.includes('modern'),
    title: 'Pirc / Modern Defense',
    typicalStructure: tk('Hypermodern d6-g6-Bg7 vs Broad Center (d4+e4)'),
    structureNote: tk('White builds a commanding central space advantage while Black counters the d4/e4 pawns from the flanks with ...c5, ...e5, or ...b5.'),
    white: {
      attack: tk('Launch the Austrian Attack (f4, Nf3, e5) or 150 Attack (Be3, Qd2, f3, 0-0-0, Bh6/h4-h5) to rip open the kingside before Black undermines d4.'),
      defense: tk('Hold d4 and e4 steady against ...c5/...e5/...Nc6 without overextending pawns into premature weaknesses.'),
      motifs: ['Be3-f3-Qd2-h4', 'Austrian f4 + e5', 'Bh6 trade Bg7'],
    },
    black: {
      attack: tk('Strike the center once developed with ...c5 or ...e5, open the long a1-h8 diagonal for Bg7, and counter on the queenside with ...a6-...b5/...Qa5.'),
      defense: tk('Use ...c6 + ...b5 or ...h5 stops to deflect White’s Bh6/h4-h5 assault and guard dark squares around g7.'),
      motifs: ['...c5 / ...e5 hit', 'Bg7 → d4/a1', '...a6 + ...b5'],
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
  isGenericStart?: boolean;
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
              ? tk('Push g4-h4-h5 on the kingside to crack open files directly against Black’s king shelter.')
              : tk('Push a4-b4-b5 on the queenside to open the a/b-files toward Black’s castled king.'),
          defense: tk('Keep the front pawn shield unmoved (avoid h3/b3 hooks unless forced) and counter sacrifice motifs fast.'),
          motifs: wk === 'queenside' ? ['g4-h4-h5', 'Open h/g-file'] : ['a4-b4-b5', 'Open a/b-file'],
        },
        black: {
          attack:
            bk === 'kingside'
              ? tk('Push ...a5-...b5-...b4 or ...c5 on the queenside to breach White’s king shelter first.')
              : tk('Push ...g5-...h5-...h4 on the kingside to rip open lines against White’s castled king.'),
          defense: tk('Never create gratuitous pawn hooks in front of your own king and slow enemy pawn advances with active counter-threats.'),
          motifs: bk === 'kingside' ? ['...a5-...b5', '...Rc8 → c-file'] : ['...g5-...h5', 'Open h/g-file'],
        },
      };
    }

    if (wk === 'center' && bk === 'center') {
      return {
        title: tk('Opening mobilization'),
        white: {
          attack: tk('Contest central squares (e4/d4/e5/d5), develop minor pieces toward active diagonals, and prepare to open files if Black delays castling.'),
          defense: tk('Complete kingside development and castle cleanly before opening central e/d files.'),
          motifs: ['Center control', 'Rapid dev + 0-0'],
        },
        black: {
          attack: tk('Challenge the center with timely ...d5/...c5/...e5 breaks and target undefended minor pieces along central diagonals.'),
          defense: tk('Do not lag in development; prioritize castling before forcing sharp central complications.'),
          motifs: ['...d5 / ...c5', 'King safety'],
        },
      };
    }

    return {
      title: tk('Middlegame struggle'),
      white: {
        attack: tk('Place rooks on open or half-open files, route the worst minor piece toward forward outposts, and attack the base of Black’s pawn chain.'),
        defense: tk('Cover back-rank tactics and keep Black’s knights from anchoring into weak central or kingside holes.'),
        motifs: ['Open/half-open files', 'Target pawn base'],
      },
      black: {
        attack: tk('Look for timely pawn breaks (...c5, ...d5, or ...e5) to activate rooks and counter-attack overextended squares.'),
        defense: tk('Consolidate any weak/backward pawns, trade off White’s strongest attacking piece, and keep king safety sealed.'),
        motifs: ['Pawn break', 'Trade active attacker'],
      },
    };
  } catch {
    return {
      title: tk('Balanced position'),
      white: {
        attack: tk('Coordinate pieces toward central outposts and challenge Black’s pawn chain.'),
        defense: tk('Maintain king safety and protect undefended central pawns.'),
        motifs: ['Central outposts'],
      },
      black: {
        attack: tk('Prepare a central pawn break to activate your pieces and create counterplay.'),
        defense: tk('Keep the king sheltered and neutralize White’s most active minor piece.'),
        motifs: ['Central break'],
      },
    };
  }
}

/**
 * Generates concrete pawn-structure and opening attacking/defensive plans
 * for both White and Black for any position in a repertoire line.
 */
export function analyzeLineConcepts(
  fen: string,
  opening?: { eco?: string; name?: string } | null,
): LineConcepts {
  const eco = (opening?.eco || '').trim().toUpperCase();
  const nameLower = (opening?.name || '').trim().toLowerCase();
  const isStarting = fen.startsWith('rnbqkbnr/pppppppp/8/8/');
  const structureHit = isStarting ? { id: 'other' as const, owner: null } : classifyPawnStructure(fen);
  const structureName = structureHit.id !== 'other' ? STRUCTURES[structureHit.id].name : null;
  const liveStructureSpec = structureHit.id !== 'other' ? STRUCTURE_CONCEPTS[structureHit.id] : undefined;

  if (eco || nameLower) {
    const matched = CURATED_CONCEPTS.find((entry) => entry.match(eco, nameLower));
    if (matched) {
      if (liveStructureSpec && structureName) {
        const whiteOwns = structureHit.owner === 'w' || structureHit.owner === null;
        return {
          source: 'opening',
          title: matched.title,
          structureName,
          typicalStructure: structureName,
          structureNote: liveStructureSpec.note,
          white: whiteOwns ? liveStructureSpec.withSide : liveStructureSpec.againstSide,
          black: whiteOwns ? liveStructureSpec.againstSide : liveStructureSpec.withSide,
        };
      }
      return {
        source: 'opening',
        title: matched.title,
        structureName,
        typicalStructure: matched.typicalStructure,
        structureNote: matched.structureNote,
        white: matched.white,
        black: matched.black,
      };
    }
  }

  if (structureHit.id !== 'other') {
    const info = STRUCTURES[structureHit.id];
    const whiteOwns = structureHit.owner === 'w' || structureHit.owner === null;
    if (liveStructureSpec) {
      return {
        source: 'structure',
        title: info.name,
        structureName: info.name,
        typicalStructure: info.name,
        structureNote: liveStructureSpec.note,
        white: whiteOwns ? liveStructureSpec.withSide : liveStructureSpec.againstSide,
        black: whiteOwns ? liveStructureSpec.againstSide : liveStructureSpec.withSide,
      };
    }
    return {
      source: 'structure',
      title: info.name,
      structureName: info.name,
      typicalStructure: info.name,
      structureNote: null,
      white: {
        attack: whiteOwns ? info.planWith : info.planAgainst,
        defense: whiteOwns ? info.planAgainst : info.planWith,
        motifs: [],
      },
      black: {
        attack: whiteOwns ? info.planAgainst : info.planWith,
        defense: whiteOwns ? info.planWith : info.planAgainst,
        motifs: [],
      },
    };
  }

  if (isStarting) {
    return {
      source: 'position',
      title: tk('Start position'),
      structureName: null,
      typicalStructure: null,
      structureNote: null,
      isGenericStart: true,
      white: { attack: '', defense: '', motifs: [] },
      black: { attack: '', defense: '', motifs: [] },
    };
  }

  const pos = fallbackPositionConcepts(fen);
  return {
    source: 'position',
    title: pos.title,
    structureName: null,
    typicalStructure: null,
    structureNote: null,
    white: pos.white,
    black: pos.black,
  };
}

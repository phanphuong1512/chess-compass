import { tk } from '@/lib/i18n';
/** Known opening traps, matched as a SAN prefix of the game. `victim` is the side that falls for it. */
export interface TrapDefinition {
  id: string;
  name: string;
  victim: 'w' | 'b';
  line: string[];
}

export const KNOWN_TRAPS: TrapDefinition[] = [
  {
    id: 'fried-liver',
    name: tk('Fried Liver (…Nxd5? Nxf7)'),
    victim: 'b',
    line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7'],
  },
  {
    id: 'legal',
    name: tk('Légal trap'),
    victim: 'b',
    line: ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6', 'Nxe5', 'Bxd1'],
  },
  {
    id: 'blackburne-shilling',
    name: tk('Blackburne Shilling Gambit'),
    victim: 'w',
    line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4', 'Nxe5', 'Qg5', 'Nxf7', 'Qxg2'],
  },
  {
    id: 'noahs-ark',
    name: tk("Noah's Ark trap"),
    victim: 'w',
    line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'd6', 'd4', 'b5', 'Bb3', 'Nxd4', 'Nxd4', 'exd4', 'Qxd4', 'c5'],
  },
  {
    id: 'fishing-pole',
    name: tk('Fishing Pole trap'),
    victim: 'w',
    line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Ng4', 'h3', 'h5', 'hxg4', 'hxg4'],
  },
  {
    id: 'elephant',
    name: tk('Elephant trap (QGD)'),
    victim: 'w',
    line: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Nbd7', 'cxd5', 'exd5', 'Nxd5', 'Nxd5', 'Bxd8', 'Bb4+'],
  },
  {
    id: 'lasker',
    name: tk('Lasker trap (Albin)'),
    victim: 'w',
    line: ['d4', 'd5', 'c4', 'e5', 'dxe5', 'd4', 'e3', 'Bb4+', 'Bd2', 'dxe3'],
  },
  {
    id: 'englund',
    name: tk('Englund Gambit trap'),
    victim: 'w',
    line: ['d4', 'e5', 'dxe5', 'Qe7', 'Nf3', 'Nc6', 'Bf4', 'Qb4+', 'Bd2', 'Qxb2'],
  },
  {
    id: 'kieninger',
    name: tk('Kieninger trap (Budapest)'),
    victim: 'w',
    line: ['d4', 'Nf6', 'c4', 'e5', 'dxe5', 'Ng4', 'Nf3', 'Nc6', 'Bf4', 'Bb4+', 'Nbd2', 'Qe7', 'a3', 'Ngxe5', 'axb4', 'Nd3#'],
  },
  {
    id: 'stafford',
    name: tk('Stafford Gambit lines'),
    victim: 'w',
    line: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6', 'Nxc6', 'dxc6'],
  },
  {
    id: 'scholar',
    name: tk("Scholar's mate"),
    victim: 'b',
    line: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
  },
  {
    id: 'scholar-qh5',
    name: tk("Scholar's mate"),
    victim: 'b',
    line: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'],
  },
];

export function matchTrap(sans: string[]): TrapDefinition | null {
  for (const trap of KNOWN_TRAPS) {
    if (trap.line.length <= sans.length && trap.line.every((san, i) => sans[i] === san)) return trap;
  }
  return null;
}

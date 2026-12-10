import { Chess } from 'chess.js';
import type { ExplorerResult, ExplorerMove } from '@/types/chess';
import { normalizeFen } from './dag';
import ecoEncyclopediaRaw from './ecoEncyclopedia.json';

interface EcoEncyclopediaPayload {
  names: Array<[string, string]>;
  nodes: Array<[string, number, number, Array<[string, string, number, number]>]>;
}

interface MasterBookMoveEntry {
  san: string;
  uci: string;
  white: number;
  draws: number;
  black: number;
  averageRating: number;
  targetEpd?: string;
}

interface MasterBookNode {
  white: number;
  draws: number;
  black: number;
  opening?: { eco: string; name: string };
  isExactOpening?: boolean;
  moves: Map<string, MasterBookMoveEntry>;
}

interface OpeningSeedLine {
  eco: string;
  name: string;
  moves: string[];
}

export const CANONICAL_OPENING_LINES: OpeningSeedLine[] = [
  // ======================== 1. e4 OPEN GAMES ========================
  {
    eco: 'C65',
    name: 'Ruy Lopez: Berlin Defense',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6', 'dxe5', 'Nf5', 'Qxd8+', 'Kxd8'],
  },
  {
    eco: 'C84',
    name: 'Ruy Lopez: Closed Morphy Defense',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'],
  },
  {
    eco: 'C78',
    name: 'Ruy Lopez: Arkhangelsk Variation',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'b5', 'Bb3', 'Bb7', 'd3', 'Bc5'],
  },
  {
    eco: 'C89',
    name: 'Ruy Lopez: Marshall Attack',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'c3', 'd5'],
  },
  {
    eco: 'C68',
    name: 'Ruy Lopez: Exchange Variation',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O', 'f6', 'd4', 'exd4', 'Nxd4'],
  },
  {
    eco: 'C53',
    name: 'Italian Game: Giuoco Piano',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'a6', 'Bb3', 'Ba7'],
  },
  {
    eco: 'C54',
    name: 'Italian Game: Giuoco Piano Main Line',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+', 'Bd2', 'Bxd2+'],
  },
  {
    eco: 'C55',
    name: 'Italian Game: Two Knights Defense',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'O-O', 'd6', 'c3'],
  },
  {
    eco: 'C57',
    name: 'Italian Game: Knight Attack (Fried Liver)',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5', 'Bb5+', 'c6', 'dxc6', 'bxc6'],
  },
  {
    eco: 'C51',
    name: 'Italian Game: Evans Gambit',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5', 'd4', 'exd4', 'O-O'],
  },
  {
    eco: 'C45',
    name: 'Scotch Game: Classical & Mieses',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nxc6', 'bxc6', 'e5', 'Qe7', 'Qe2', 'Nd5'],
  },
  {
    eco: 'C45',
    name: 'Scotch Game: Schmidt Variation',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5', 'Be3', 'Qf6', 'c3', 'Nge7'],
  },
  {
    eco: 'C47',
    name: 'Four Knights Game: Scotch & Spanish',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Bb5', 'Bb4', 'O-O', 'O-O', 'd3', 'd6'],
  },
  {
    eco: 'C28',
    name: 'Vienna Game: Falkbeer & Stanley',
    moves: ['e4', 'e5', 'Nc3', 'Nf6', 'Bc4', 'Nxe4', 'Qh5', 'Nd6', 'Bb3', 'Nc6', 'Nb5', 'g6', 'Qf3', 'f5'],
  },
  {
    eco: 'C29',
    name: 'Vienna Game: Vienna Gambit, Main Line',
    moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3', 'Be7', 'd4', 'O-O'],
  },
  {
    eco: 'C25',
    name: 'Vienna Game: Max Lange Defense',
    moves: ['e4', 'e5', 'Nc3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bb4', 'Nge2', 'd5'],
  },
  {
    eco: 'C42',
    name: "Petrov's Defense: Classical Attack",
    moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4', 'd5', 'Bd3', 'Nc6', 'O-O', 'Be7'],
  },
  {
    eco: 'C43',
    name: "Petrov's Defense: Steinitz Attack",
    moves: ['e4', 'e5', 'Nf3', 'Nf6', 'd4', 'Nxe4', 'Bd3', 'd5', 'Nxe5', 'Nd7'],
  },
  {
    eco: 'C41',
    name: 'Philidor Defense: Hanham Variation',
    moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Nf6', 'Nc3', 'Nbd7', 'Bc4', 'Be7', 'O-O', 'O-O'],
  },
  {
    eco: 'C34',
    name: "King's Gambit Accepted",
    moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4', 'g4', 'Ne5'],
  },

  // ======================== 1. e4 c5 SICILIAN ========================
  {
    eco: 'B90',
    name: 'Sicilian Defense: Najdorf Variation',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3'],
  },
  {
    eco: 'B96',
    name: 'Sicilian Defense: Najdorf Variation, 6.Bg5',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Be7', 'Qf3'],
  },
  {
    eco: 'B92',
    name: 'Sicilian Defense: Najdorf Variation, 6.Be2',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be2', 'e5', 'Nb3', 'Be7'],
  },
  {
    eco: 'B76',
    name: 'Sicilian Defense: Dragon Yugoslav Attack',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6'],
  },
  {
    eco: 'B60',
    name: 'Sicilian Defense: Richter-Rauzer',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Nc6', 'Bg5', 'e6', 'Qd2', 'a6'],
  },
  {
    eco: 'B33',
    name: 'Sicilian Defense: Sveshnikov Variation',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5'],
  },
  {
    eco: 'B48',
    name: 'Sicilian Defense: Taimanov Variation',
    moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3', 'Qc7', 'Be3', 'a6', 'Qd2', 'Nf6'],
  },
  {
    eco: 'B42',
    name: 'Sicilian Defense: Kan Variation',
    moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6', 'Bd3', 'Bc5', 'Nb3', 'Ba7'],
  },
  {
    eco: 'B35',
    name: 'Sicilian Defense: Accelerated Dragon',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6', 'c4', 'Bg7', 'Be3', 'Nf6', 'Nc3'],
  },
  {
    eco: 'B30',
    name: 'Sicilian Defense: Rossolimo Attack',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'O-O', 'Bg7', 'Re1', 'e5', 'c3', 'Nge7'],
  },
  {
    eco: 'B52',
    name: 'Sicilian Defense: Moscow Variation',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'Bb5+', 'Bd7', 'Bxd7+', 'Qxd7', 'O-O', 'Nc6', 'c3'],
  },
  {
    eco: 'B22',
    name: 'Sicilian Defense: Alapin Variation',
    moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3', 'Nc6', 'cxd4', 'd6'],
  },
  {
    eco: 'B22',
    name: 'Sicilian Defense: Alapin Variation, 2...d5',
    moves: ['e4', 'c5', 'c3', 'd5', 'exd5', 'Qxd5', 'd4', 'Nf6', 'Nf3', 'e6'],
  },
  {
    eco: 'B25',
    name: 'Sicilian Defense: Closed, Main Line',
    moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6', 'Be3', 'e5'],
  },
  {
    eco: 'B21',
    name: 'Sicilian Defense: Smith-Morra Gambit',
    moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6', 'Nf3', 'd6', 'Bc4', 'e6'],
  },

  // ======================== 1. e4 e6 FRENCH ========================
  {
    eco: 'C02',
    name: 'French Defense: Advance Variation',
    moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6', 'a3', 'c4'],
  },
  {
    eco: 'C18',
    name: 'French Defense: Winawer Variation',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5', 'a3', 'Bxc3+', 'bxc3', 'Ne7', 'Qg4'],
  },
  {
    eco: 'C11',
    name: 'French Defense: Classical System',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e5', 'Nfd7', 'Bxe7', 'Qxe7', 'f4'],
  },
  {
    eco: 'C07',
    name: 'French Defense: Tarrasch 3...c5',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nd2', 'c5', 'exd5', 'Qxd5', 'Ngf3', 'cxd4', 'Bc4', 'Qd6'],
  },
  {
    eco: 'C01',
    name: 'French Defense: Exchange Variation',
    moves: ['e4', 'e6', 'd4', 'd5', 'exd5', 'exd5', 'Nf3', 'Nf6', 'Bd3', 'Bd6', 'O-O', 'O-O'],
  },

  // ======================== 1. e4 c6 CARO-KANN ========================
  {
    eco: 'B12',
    name: 'Caro-Kann Defense: Advance Variation (3...Bf5)',
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6', 'Be2', 'c5', 'Be3', 'Qb6'],
  },
  {
    eco: 'B12',
    name: 'Caro-Kann Defense: Advance Short Variation',
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'h4', 'h5', 'c4', 'e6', 'Nc3'],
  },
  {
    eco: 'B12',
    name: 'Caro-Kann Defense: Advance Tal/Botvinnik 3...c5',
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'c5', 'dxc5', 'Nc6', 'Bb5', 'e6'],
  },
  {
    eco: 'B18',
    name: 'Caro-Kann Defense: Classical Main Line',
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6', 'Nf3', 'Nd7'],
  },
  {
    eco: 'B15',
    name: 'Caro-Kann Defense: Tartakower Variation',
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Nxf6+', 'exf6', 'c3', 'Bd6'],
  },
  {
    eco: 'B13',
    name: 'Caro-Kann Defense: Panov Attack',
    moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'c4', 'Nf6', 'Nc3', 'Nc6', 'Nf3', 'Bg4'],
  },
  {
    eco: 'B13',
    name: 'Caro-Kann Defense: Exchange Variation',
    moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'Bd3', 'Nc6', 'c3', 'Nf6', 'Bf4'],
  },
  {
    eco: 'B11',
    name: 'Caro-Kann Defense: Two Knights Attack',
    moves: ['e4', 'c6', 'Nc3', 'd5', 'Nf3', 'Bg4', 'h3', 'Bxf3', 'Qxf3', 'e6'],
  },

  // ======================== OTHER 1.e4 DEFENSES ========================
  {
    eco: 'B07',
    name: 'Pirc Defense: Austrian Attack',
    moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'f4', 'Bg7', 'Nf3', 'O-O', 'Bd3'],
  },
  {
    eco: 'B06',
    name: 'Modern Defense: Standard',
    moves: ['e4', 'g6', 'd4', 'Bg7', 'Nc3', 'd6', 'Be3', 'a6'],
  },
  {
    eco: 'B01',
    name: 'Scandinavian Defense: 3...Qa5',
    moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'Bf5'],
  },
  {
    eco: 'B01',
    name: 'Scandinavian Defense: 2...Nf6',
    moves: ['e4', 'd5', 'exd5', 'Nf6', 'd4', 'Nxd5', 'Nf3', 'g6', 'Be2', 'Bg7'],
  },
  {
    eco: 'B04',
    name: 'Alekhine Defense: Modern Variation',
    moves: ['e4', 'Nf6', 'e5', 'Nd5', 'd4', 'd6', 'Nf3', 'Bg4', 'Be2', 'e6'],
  },

  // ======================== 1. d4 QUEEN'S GAMBIT & SLAV ========================
  {
    eco: 'D37',
    name: "Queen's Gambit Declined: Main Line",
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'Be7', 'Bf4', 'O-O', 'e3', 'Nbd7'],
  },
  {
    eco: 'D35',
    name: "Queen's Gambit Declined: Exchange Variation",
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5', 'exd5', 'Bg5', 'Be7', 'e3', 'c6', 'Bd3'],
  },
  {
    eco: 'D38',
    name: "Queen's Gambit Declined: Ragozin",
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'Bb4', 'Bg5', 'h6', 'Bh4'],
  },
  {
    eco: 'D27',
    name: "Queen's Gambit Accepted: Classical",
    moves: ['d4', 'd5', 'c4', 'dxc4', 'Nf3', 'Nf6', 'e3', 'e6', 'Bxc4', 'c5', 'O-O', 'a6'],
  },
  {
    eco: 'D15',
    name: 'Slav Defense: Main Line 4...a6',
    moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5', 'e3', 'e6', 'Bxc4'],
  },
  {
    eco: 'D45',
    name: 'Semi-Slav Defense: Meran & Anti-Meran',
    moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'e6', 'e3', 'Nbd7', 'Bd3', 'dxc4', 'Bxc4', 'b5'],
  },

  // ======================== 1. d4 Nf6 INDIAN DEFENSES ========================
  {
    eco: 'E06',
    name: 'Catalan Opening: Closed Variation',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'Be7', 'Nf3', 'O-O', 'O-O', 'dxc4', 'Qc2'],
  },
  {
    eco: 'E04',
    name: 'Catalan Opening: Open Variation',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'dxc4', 'Nf3', 'a6', 'O-O', 'Nc6'],
  },
  {
    eco: 'E32',
    name: 'Nimzo-Indian Defense: Classical 4.Qc2',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'Qc2', 'O-O', 'a3', 'Bxc3+', 'Qxc3', 'b6'],
  },
  {
    eco: 'E46',
    name: 'Nimzo-Indian Defense: Rubinstein 4.e3',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e3', 'O-O', 'Bd3', 'd5', 'Nf3', 'c5'],
  },
  {
    eco: 'E15',
    name: "Queen's Indian Defense: 4.g3 Ba6",
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'b6', 'g3', 'Ba6', 'b3', 'Bb4+', 'Bd2', 'Be7'],
  },
  {
    eco: 'E11',
    name: 'Bogo-Indian Defense',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'Bb4+', 'Bd2', 'Qe7', 'g3', 'Nc6'],
  },
  {
    eco: 'E97',
    name: "King's Indian Defense: Mar del Plata Attack",
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7'],
  },
  {
    eco: 'E81',
    name: "King's Indian Defense: Sämisch Attack",
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3', 'O-O', 'Be3', 'e5'],
  },
  {
    eco: 'E62',
    name: "King's Indian Defense: Fianchetto Variation",
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nf3', 'Bg7', 'g3', 'O-O', 'Bg2', 'd6', 'O-O', 'Nc6'],
  },
  {
    eco: 'D85',
    name: 'Grünfeld Defense: Exchange Variation',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3', 'Bg7', 'Nf3', 'c5'],
  },
  {
    eco: 'A70',
    name: 'Benoni Defense: Modern Main Line',
    moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6', 'Nc3', 'exd5', 'cxd5', 'd6', 'e4', 'g6'],
  },
  {
    eco: 'A57',
    name: 'Benko Gambit',
    moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'bxa6', 'g6'],
  },
  {
    eco: 'D02',
    name: 'London System: Main Line',
    moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'c5', 'c3', 'Nc6', 'Nd2', 'e6', 'Ngf3', 'Bd6'],
  },
  {
    eco: 'A46',
    name: 'Indian Defense: London System vs 1...Nf6',
    moves: ['d4', 'Nf6', 'Bf4', 'e6', 'e3', 'c5', 'c3', 'Nc6', 'Nd2', 'd5'],
  },
  {
    eco: 'D00',
    name: 'Rapport-Jobava System: Main Line',
    moves: ['d4', 'd5', 'Nc3', 'Nf6', 'Bf4', 'c5', 'e3', 'a6', 'Nf3'],
  },
  {
    eco: 'A45',
    name: 'Trompowsky Attack',
    moves: ['d4', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'd5', 'e3', 'c5'],
  },
  {
    eco: 'A87',
    name: 'Dutch Defense: Leningrad Variation',
    moves: ['d4', 'f5', 'g3', 'Nf6', 'Bg2', 'g6', 'Nf3', 'Bg7', 'O-O', 'O-O', 'c4', 'd6'],
  },
  {
    eco: 'A81',
    name: 'Dutch Defense: Stonewall',
    moves: ['d4', 'f5', 'g3', 'Nf6', 'Bg2', 'e6', 'Nf3', 'Be7', 'O-O', 'O-O', 'c4', 'd5'],
  },

  // ======================== FLANK OPENINGS (c4, Nf3, g3) ========================
  {
    eco: 'A20',
    name: 'English Opening: Reversed Sicilian',
    moves: ['c4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2', 'Nb6'],
  },
  {
    eco: 'A34',
    name: 'English Opening: Symmetrical Variation',
    moves: ['c4', 'c5', 'Nf3', 'Nf6', 'Nc3', 'Nc6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2', 'Nc7'],
  },
  {
    eco: 'A16',
    name: 'English Opening: Anglo-Indian',
    moves: ['c4', 'Nf6', 'Nc3', 'g6', 'e4', 'd6', 'd4', 'Bg7', 'Nf3', 'O-O'],
  },
  {
    eco: 'A09',
    name: 'Réti Opening: Advance Variation',
    moves: ['Nf3', 'd5', 'c4', 'd4', 'b4', 'f6', 'e3', 'e5'],
  },
  {
    eco: 'A06',
    name: 'Réti Opening: Neo-Catalan',
    moves: ['Nf3', 'd5', 'g3', 'Nf6', 'Bg2', 'e6', 'O-O', 'Be7', 'c4', 'O-O', 'd4'],
  },
  {
    eco: 'A07',
    name: "King's Indian Attack",
    moves: ['Nf3', 'd5', 'g3', 'Nf6', 'Bg2', 'c6', 'O-O', 'Bg4', 'd3', 'Nbd7'],
  },
  {
    eco: 'A01',
    name: 'Nimzo-Larsen Attack',
    moves: ['b3', 'e5', 'Bb2', 'Nc6', 'e3', 'Nf6', 'Bb5'],
  },
  {
    eco: 'A00',
    name: 'King\'s Indian Attack: Yugoslav Variation, Main Line',
    moves: ['g3', 'd5', 'Bg2', 'Nf6', 'Nf3', 'c6', 'O-O', 'Bg4'],
  },
];

// Index maps: exact 4-field normalized FEN AND 3-field fallback (piece+turn+castling)
const MASTER_BOOK_EXACT = new Map<string, MasterBookNode>();
const MASTER_BOOK_3FIELD = new Map<string, MasterBookNode>();
let bookIndexBuilt = false;

function fenThreeFieldKey(fen: string): string {
  return fen.split(' ').slice(0, 3).join(' ');
}

function getOrCreateBookNode(fenOrEpd: string): MasterBookNode {
  const exact = normalizeFen(fenOrEpd);
  let node = MASTER_BOOK_EXACT.get(exact);
  if (!node) {
    node = { white: 0, draws: 0, black: 0, moves: new Map() };
    MASTER_BOOK_EXACT.set(exact, node);
    const k3 = fenThreeFieldKey(exact);
    if (!MASTER_BOOK_3FIELD.has(k3)) {
      MASTER_BOOK_3FIELD.set(k3, node);
    }
  }
  return node;
}

// Lazily build the opening-name index from the 3,865 ECO lines plus named canonical lines
function ensureBookIndex(): void {
  if (bookIndexBuilt) return;
  bookIndexBuilt = true;

  const ecoData = ecoEncyclopediaRaw as unknown as EcoEncyclopediaPayload;
  if (ecoData && Array.isArray(ecoData.nodes) && Array.isArray(ecoData.names)) {
    // Pass 1: register all 7,983 official ECO positions
    for (let i = 0; i < ecoData.nodes.length; i++) {
      const [epd, nameIdx, exactFlag] = ecoData.nodes[i];
      const [eco, name] = ecoData.names[nameIdx] ?? ['A00', 'Book Position'];
      const node = getOrCreateBookNode(epd);
      node.opening = { eco, name };
      node.isExactOpening = exactFlag === 1;
    }

    // Pass 2: connect all official ECO edges & transposition closure
    for (let i = 0; i < ecoData.nodes.length; i++) {
      const [epd, , , rawMoves] = ecoData.nodes[i];
      const node = MASTER_BOOK_EXACT.get(epd);
      if (!node || !rawMoves) continue;

      for (const [san, uci, targetIdx] of rawMoves) {
        const targetTuple = ecoData.nodes[targetIdx];
        if (!targetTuple) continue;
        const targetEpd = targetTuple[0];
        // The ECO encyclopedia gives names and moves, not game counts. Statistics come only
        // from the real Masters book below (loadOpeningBook).
        if (!node.moves.has(san)) {
          node.moves.set(san, { san, uci, white: 0, draws: 0, black: 0, averageRating: 0, targetEpd });
        }
      }
    }
  }

  // Pass 3: names of well-known lines that run past the ECO tables. Names only, no statistics.
  for (const line of CANONICAL_OPENING_LINES) {
    const chess = new Chess();
    for (let i = 0; i < line.moves.length; i++) {
      const parentNode = getOrCreateBookNode(chess.fen());
      let moveRes;
      try {
        moveRes = chess.move(line.moves[i]);
      } catch {
        break;
      }
      if (!moveRes) break;
      const uci = moveRes.from + moveRes.to + (moveRes.promotion || '');
      const targetEpd = normalizeFen(chess.fen());
      if (!parentNode.moves.has(moveRes.san)) {
        parentNode.moves.set(moveRes.san, { san: moveRes.san, uci, white: 0, draws: 0, black: 0, averageRating: 0, targetEpd });
      }
      const childNode = getOrCreateBookNode(chess.fen());
      if (!childNode.opening || (!childNode.isExactOpening && i >= 1)) {
        childNode.opening = { eco: line.eco, name: line.name };
      }
    }
  }
}

function findBookNode(fen: string): MasterBookNode | undefined {
  ensureBookIndex();
  const exact = normalizeFen(fen);
  return MASTER_BOOK_EXACT.get(exact) ?? MASTER_BOOK_3FIELD.get(fenThreeFieldKey(exact));
}

function findMoveOpeningTarget(
  parentNode: MasterBookNode | undefined,
  sanOrUci: string
): { eco: string; name: string } | null {
  if (!parentNode) return null;
  let entry = parentNode.moves.get(sanOrUci);
  if (!entry) {
    for (const m of parentNode.moves.values()) {
      if (m.uci === sanOrUci || m.san === sanOrUci) {
        entry = m;
        break;
      }
    }
  }
  if (!entry || !entry.targetEpd) return null;
  const target = MASTER_BOOK_EXACT.get(entry.targetEpd);
  return target?.opening ?? null;
}

/**
 * Look up opening ECO code and name by FEN across all 3,865 official ECO openings (~7,983 positions).
 */
export function lookupOpeningByFen(fen: string): { eco: string; name: string } | null {
  const node = findBookNode(fen);
  if (!node?.opening || node.opening.name === 'Starting Position') return null;
  return node.opening;
}

/**
 * Scans a line's FEN history backwards (Chessbook getLastEcoCode pattern)
 * to return the deepest recognized opening + whether the current tip is still in book.
 */
export function lookupOpeningByMoveHistory(
  fens: string[]
): {
  eco: string;
  name: string;
  inBook: boolean;
  isExactOpening: boolean;
  lastBookPly: number;
} | null {
  if (!fens || fens.length === 0) return null;
  ensureBookIndex();

  const lastFen = fens[fens.length - 1];
  const tipNode = findBookNode(lastFen);
  const inBook = Boolean(tipNode);

  for (let i = fens.length - 1; i >= 0; i--) {
    const node = findBookNode(fens[i]);
    if (node?.opening && node.opening.name !== 'Starting Position') {
      return {
        eco: node.opening.eco,
        name: node.opening.name,
        inBook,
        isExactOpening: Boolean(node.isExactOpening),
        lastBookPly: i,
      };
    }
  }
  return null;
}

/**
 * Checks whether playing `sanOrUci` from `fen` lands in an official book position
 * (including via transposition) and returns its ECO code and opening name.
 */
export function lookupOpeningAfterMove(
  fen: string,
  sanOrUci: string
): { eco: string; name: string; isBookMove: boolean } | null {
  if (!sanOrUci) return null;
  const parentNode = findBookNode(fen);
  const directTarget = findMoveOpeningTarget(parentNode, sanOrUci);
  if (directTarget && directTarget.name !== 'Starting Position') {
    return { ...directTarget, isBookMove: true };
  }

  // Fallback for transpositions arriving from unindexed move orders
  try {
    const chess = new Chess(fen);
    const mv =
      sanOrUci.length >= 4 && /^[a-h][1-8][a-h][1-8]/.test(sanOrUci)
        ? chess.move({
            from: sanOrUci.slice(0, 2),
            to: sanOrUci.slice(2, 4),
            promotion: sanOrUci[4] || undefined,
          })
        : chess.move(sanOrUci);
    if (mv) {
      const targetNode = findBookNode(chess.fen());
      if (targetNode) {
        const opening = targetNode.opening ?? parentNode?.opening;
        return {
          eco: opening?.eco || 'A00',
          name: opening?.name || 'Book Position',
          isBookMove: true,
        };
      }
    }
  } catch {
    // Ignore invalid moves
  }
  return null;
}

// ---------------------------------------------------------------------------
// Real game statistics: the Lichess Masters book (scripts/build-opening-book.ts)
// ---------------------------------------------------------------------------

type BookMoveRow = [string, string, number, number, number, number];
type BookEntry = [number, number, number, BookMoveRow[]];
export interface OpeningBookFile {
  source: string;
  minGames: number;
  maxPly: number;
  builtAt: string;
  positions: Record<string, BookEntry>;
}

let mastersBook: OpeningBookFile | null = null;
let mastersBookLoad: Promise<OpeningBookFile | null> | null = null;
const bookListeners = new Set<() => void>();

const bookKey = (fen: string) => fen.trim().split(/\s+/).slice(0, 4).join(' ');

/** Installs a book directly (tests, scripts). */
export function setOpeningBook(book: OpeningBookFile | null): void {
  mastersBook = book;
  bookListeners.forEach((l) => l());
}

/** Loads /data/opening-book.json once in the browser. Resolves null when it cannot be loaded. */
export function loadOpeningBook(): Promise<OpeningBookFile | null> {
  if (mastersBook) return Promise.resolve(mastersBook);
  if (typeof window === 'undefined') return Promise.resolve(null);
  mastersBookLoad ??= fetch('/data/opening-book.json')
    .then((r) => (r.ok ? (r.json() as Promise<OpeningBookFile>) : null))
    .then((book) => {
      if (book) setOpeningBook(book);
      return book;
    })
    .catch(() => {
      mastersBookLoad = null;
      return null;
    });
  return mastersBookLoad;
}

export function isOpeningBookLoaded(): boolean {
  return mastersBook !== null;
}

/** Re-render hook support: called whenever the book is installed. */
export function onOpeningBookChange(listener: () => void): () => void {
  bookListeners.add(listener);
  return () => bookListeners.delete(listener);
}

/**
 * Known ECO moves from `fen` (names only). Game counts are zero: the ECO tables hold no
 * statistics. Moves are ordered by Masters popularity when the book has the position.
 */
export function getBookMovesForPosition(fen: string): Array<{
  san: string;
  uci: string;
  eco: string;
  name: string;
  white: number;
  draws: number;
  black: number;
  averageRating: number;
}> {
  const node = findBookNode(fen);
  if (!node) return [];
  const stats = getMasterBookData(fen);
  const games = new Map((stats?.moves ?? []).map((m) => [m.san, m.white + m.draws + m.black]));
  return Array.from(node.moves.values())
    .map((m) => {
      const targetOpening = (m.targetEpd ? MASTER_BOOK_EXACT.get(m.targetEpd)?.opening : null) ?? node.opening;
      return {
        san: m.san,
        uci: m.uci,
        eco: targetOpening?.eco || 'A00',
        name: targetOpening?.name || 'Book position',
        white: 0,
        draws: 0,
        black: 0,
        averageRating: 0,
      };
    })
    .sort((a, b) => (games.get(b.san) ?? 0) - (games.get(a.san) ?? 0));
}

/**
 * Marks which moves of a live explorer result are named ECO book moves. The live result's own
 * moves and counts are kept as they are; nothing is added.
 */
export function enrichExplorerResultWithEcoBook(fen: string, liveResult: ExplorerResult): ExplorerResult {
  ensureBookIndex();
  const rootOpening = liveResult.opening ?? lookupOpeningByFen(fen) ?? undefined;
  return {
    ...liveResult,
    opening: rootOpening,
    moves: liveResult.moves.map((m) => {
      const hit = lookupOpeningAfterMove(fen, m.san || m.uci);
      return { ...m, isBookMove: Boolean(hit), opening: hit ? { eco: hit.eco, name: hit.name } : m.opening ?? null };
    }),
  };
}

/**
 * Real Masters game counts for `fen` from the Lichess Masters book, or null when the book is not
 * loaded or does not hold the position (fewer master games than the build threshold).
 * The rating bracket argument is accepted for old callers and ignored: the Masters database has
 * no rating bands, and adjusting its counts would invent data.
 */
export function getMasterBookData(fen: string, _ratingBracket?: string): ExplorerResult | null {
  void _ratingBracket;
  const entry = mastersBook?.positions[bookKey(fen)];
  if (!entry) return null;
  const [white, draws, black, rows] = entry;
  const moves: ExplorerMove[] = rows
    .map(([san, uci, w, d, b, avg]) => {
      const hit = lookupOpeningAfterMove(fen, san);
      return {
        uci,
        san,
        white: w,
        draws: d,
        black: b,
        averageRating: avg,
        isBookMove: Boolean(hit),
        opening: hit ? { eco: hit.eco, name: hit.name } : null,
      };
    })
    .sort((a, b) => b.white + b.draws + b.black - (a.white + a.draws + a.black));
  const opening = lookupOpeningByFen(fen) ?? undefined;
  return { white, draws, black, opening: opening && opening.name !== 'Starting Position' ? opening : undefined, moves, topGames: [] };
}

import { tk } from '@/lib/i18n';
/**
 * Board look preferences, kept on this device only (localStorage). Pure data and parsing;
 * components apply them. "default" keeps the app's own green squares (globals.css) for each colour theme.
 */
export interface BoardTheme {
  id: string;
  /** Translation key for the label. */
  label: string;
  light: string;
  dark: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'default', label: tk('Default'), light: '#eeeed2', dark: '#769656' },
  { id: 'brown', label: tk('Brown'), light: '#f0d9b5', dark: '#b58863' },
  { id: 'green', label: tk('Green'), light: '#eeeed2', dark: '#769656' },
  { id: 'blue', label: tk('Blue'), light: '#dee3e6', dark: '#8ca2ad' },
  { id: 'ocean', label: tk('Ocean'), light: '#d9e4ee', dark: '#5b7fa6' },
  { id: 'purple', label: tk('Purple'), light: '#e4dcef', dark: '#8f75ad' },
  { id: 'pink', label: tk('Pink'), light: '#f4dde3', dark: '#d0899c' },
  { id: 'olive', label: tk('Olive'), light: '#e9e6c8', dark: '#8f8c5b' },
  { id: 'grey', label: tk('Grey'), light: '#e2e2e2', dark: '#9a9a9a' },
  { id: 'forest', label: tk('Forest'), light: '#d6e3cf', dark: '#4f7a4f' },
];

export interface PieceSet {
  id: string;
  /** Display name: the set's own name, shown as is in every language. */
  name: string;
  author: string;
  license: string;
  licenseUrl: string;
}

/**
 * Piece sets with licences that allow use on a paid site. Files live in public/pieces/<id>/;
 * "cburnett" is chessground's built-in set. Credited on /about.
 */
export const PIECE_SETS: PieceSet[] = [
  { id: 'cburnett', name: 'Cburnett', author: 'Colin M.L. Burnett', license: 'GPLv2+', licenseUrl: 'https://www.gnu.org/licenses/gpl-2.0.txt' },
  { id: 'merida', name: 'Merida', author: 'Armando Hernandez Marroquin', license: 'GPLv2+', licenseUrl: 'https://www.gnu.org/licenses/gpl-2.0.txt' },
  { id: 'chessnut', name: 'Chessnut', author: 'Alexis Luengas', license: 'Apache 2.0', licenseUrl: 'https://www.apache.org/licenses/LICENSE-2.0' },
  { id: 'fantasy', name: 'Fantasy', author: 'Maurizio Monge', license: 'MIT', licenseUrl: 'https://github.com/maurimo/chess-art/blob/main/LICENSE' },
  { id: 'spatial', name: 'Spatial', author: 'Maurizio Monge', license: 'MIT', licenseUrl: 'https://github.com/maurimo/chess-art/blob/main/LICENSE' },
  { id: 'celtic', name: 'Celtic', author: 'Maurizio Monge', license: 'MIT', licenseUrl: 'https://github.com/maurimo/chess-art/blob/main/LICENSE' },
  { id: 'mpchess', name: 'MPChess', author: 'Maxime Chupin', license: 'GPLv3+', licenseUrl: 'https://www.gnu.org/licenses/gpl-3.0.txt' },
  { id: 'pirouetti', name: 'Pirouetti', author: 'pirouetti', license: 'AGPLv3+', licenseUrl: 'https://www.gnu.org/licenses/agpl-3.0.txt' },
  { id: 'kiwen-suwi', name: 'Kiwen-suwi', author: 'neverRare', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  { id: 'totoy', name: 'Totoy', author: 'Kosal Sen', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  { id: 'papercut', name: 'Papercut', author: 'Nikolay Anzarov', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  { id: 'shapes', name: 'Shapes', author: 'flugsio', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { id: 'rhosgfx', name: 'RhosGFX', author: 'RhosGFX', license: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  { id: 'pixel', name: 'Pixel', author: 'therealqtpi', license: 'AGPLv3+', licenseUrl: 'https://www.gnu.org/licenses/agpl-3.0.txt' },
];

export function pieceSetById(id: string | null | undefined): PieceSet {
  return PIECE_SETS.find((p) => p.id === id) ?? PIECE_SETS[0];
}

/** Path of one piece image, e.g. pieceUrl('merida', 'w', 'N'). Built-in set: null (chessground CSS draws it). */
export function pieceUrl(setId: string, color: 'w' | 'b', role: 'P' | 'N' | 'B' | 'R' | 'Q' | 'K'): string | null {
  const set = pieceSetById(setId);
  return set.id === 'cburnett' ? null : `/pieces/${set.id}/${color}${role}.svg`;
}

/**
 * How pieces move. Speed sets the glide; the styled ones add our own touch on landing (and a
 * stronger one on captures), for the user's moves and the replies alike. `replyScale` stretches
 * or shortens the pause before an automatic reply so it never lands mid-glide.
 */
export type MotionEffect = 'none' | 'lift' | 'bounce' | 'impact' | 'swoop';
export interface MotionStyle {
  id: string;
  label: string;
  description: string;
  durationMs: number;
  replyScale: number;
  effect: MotionEffect;
}

export const MOTION_STYLES: MotionStyle[] = [
  { id: 'none', label: tk('None'), description: tk('Pieces jump straight to their square.'), durationMs: 0, replyScale: 0.6, effect: 'none' },
  { id: 'slow', label: tk('Slow'), description: tk('A long, calm glide.'), durationMs: 380, replyScale: 1.4, effect: 'none' },
  { id: 'medium', label: tk('Medium'), description: tk('The default glide.'), durationMs: 200, replyScale: 1, effect: 'none' },
  { id: 'fast', label: tk('Fast'), description: tk('A quick flick.'), durationMs: 110, replyScale: 0.75, effect: 'none' },
  { id: 'lift', label: tk('Lift'), description: tk('The piece rises off the board, glides and settles softly.'), durationMs: 260, replyScale: 1.1, effect: 'lift' },
  { id: 'bounce', label: tk('Bounce'), description: tk('A springy landing with a little rebound.'), durationMs: 230, replyScale: 1.1, effect: 'bounce' },
  { id: 'impact', label: tk('Impact'), description: tk('Lands with a thump; captures flash.'), durationMs: 170, replyScale: 0.9, effect: 'impact' },
  { id: 'swoop', label: tk('Swoop'), description: tk('Accelerates in and spins a touch as it lands.'), durationMs: 300, replyScale: 1.15, effect: 'swoop' },
];
export const DEFAULT_MOTION = 'medium';

export function motionStyleById(id: string | null | undefined): MotionStyle {
  return MOTION_STYLES.find((m) => m.id === id) ?? MOTION_STYLES.find((m) => m.id === DEFAULT_MOTION)!;
}

export const BOARD_THEME_KEY = 'cc_board_theme';
export const PIECE_SET_KEY = 'cc_piece_set';
export const MOTION_KEY = 'cc_piece_motion';
export const BOARD_COORDS_KEY = 'cc_board_coords';
/** Fired on window after a preference changes, so open boards update at once. */
export const BOARD_PREFS_EVENT = 'cc:board-prefs';

export function boardThemeById(id: string | null | undefined): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}

/** Coordinates are on unless explicitly turned off. */
export const parseCoords = (raw: string | null | undefined) => raw !== '0';

/**
 * Inline script for <head>: sets the board colours before paint so a stored theme never flashes.
 * The default theme sets nothing, leaving the stylesheet's per-colour-theme values.
 */
export function boardThemeScript(): string {
  const map = Object.fromEntries(BOARD_THEMES.filter((t) => t.id !== 'default').map((t) => [t.id, [t.light, t.dark]]));
  const sets = PIECE_SETS.filter((p) => p.id !== 'cburnett').map((p) => p.id);
  return `(function(){try{var d=document.documentElement,m=${JSON.stringify(map)};var c=m[localStorage.getItem('${BOARD_THEME_KEY}')];if(c){d.style.setProperty('--board-light',c[0]);d.style.setProperty('--board-dark',c[1])}var p=localStorage.getItem('${PIECE_SET_KEY}');if(${JSON.stringify(sets)}.indexOf(p)>=0)d.setAttribute('data-pieces',p)}catch(e){}})()`;
}

/** Pause before an automatic reply, scaled to the chosen motion so the reply never cuts a glide short. */
export function replyDelay(baseMs: number): number {
  let id: string | null = null;
  try {
    id = localStorage.getItem(MOTION_KEY);
  } catch {}
  return Math.round(baseMs * motionStyleById(id).replyScale);
}

/** CSS for every non-default set: background images keyed on <html data-pieces>. */
export function pieceSetCss(): string {
  const roles = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' } as const;
  const rules: string[] = [];
  for (const set of PIECE_SETS) {
    if (set.id === 'cburnett') continue;
    for (const [c, color] of [['w', 'white'], ['b', 'black']] as const) {
      for (const [r, role] of Object.entries(roles)) {
        rules.push(`:root[data-pieces='${set.id}'] .cg-wrap piece.${role}.${color}{background-image:url('/pieces/${set.id}/${c}${r}.svg')}`);
      }
    }
  }
  return rules.join('\n') + '\n';
}

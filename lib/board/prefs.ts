import { tk } from '@/lib/i18n';
/**
 * Board look preferences, kept on this device only (localStorage). Pure data and parsing;
 * components apply them. "default" keeps the app's own blue-grey squares for each colour theme.
 */
export interface BoardTheme {
  id: string;
  /** Translation key for the label. */
  label: string;
  light: string;
  dark: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'default', label: tk('Default'), light: '#e6ebf2', dark: '#8da2bf' },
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

export const BOARD_THEME_KEY = 'cc_board_theme';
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
  return `(function(){try{var m=${JSON.stringify(map)};var c=m[localStorage.getItem('${BOARD_THEME_KEY}')];if(c){var s=document.documentElement.style;s.setProperty('--board-light',c[0]);s.setProperty('--board-dark',c[1])}}catch(e){}})()`;
}

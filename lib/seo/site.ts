export const SITE_URL = 'https://chesscompass.app';

/** Where the static opening guides live, per language. */
export const GUIDE_ROOT = { vi: '/khai-cuoc', en: '/openings' } as const;

/** App pages worth finding on a search engine. The rest is personal and marked noindex in next.config.ts. */
export const PUBLIC_PAGES = ['/', '/library', '/explorer', '/scout', '/puzzles', '/middlegame', '/endgames', '/leaderboard', '/pricing', '/about'] as const;

/** Pages that only show the visitor's own data. */
export const PRIVATE_PAGES = [
  '/admin', '/dashboard', '/repertoire', '/study', '/games', '/mistakes', '/statistics', '/profile', '/achievements', '/settings', '/onboarding',
] as const;

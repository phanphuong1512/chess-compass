export type StudyNavTab =
  | 'dashboard'
  | 'repertoire'
  | 'games'
  | 'scout'
  | 'blunder-review'
  | 'puzzles'
  | 'middlegame'
  | 'endgames'
  | 'statistics'
  | 'explorer'
  | 'library'
  | 'leaderboard'
  | 'achievements'
  | 'profile'
  | 'settings'
  | 'pricing'
  | 'about';

export const STUDY_TAB_PATHS: Record<StudyNavTab, string> = {
  dashboard: '/dashboard',
  repertoire: '/repertoire',
  scout: '/scout',
  explorer: '/explorer',
  library: '/library',
  'blunder-review': '/mistakes',
  puzzles: '/puzzles',
  middlegame: '/middlegame',
  endgames: '/endgames',
  games: '/games',
  statistics: '/statistics',
  leaderboard: '/leaderboard',
  achievements: '/achievements',
  profile: '/profile',
  settings: '/settings',
  pricing: '/pricing',
  about: '/about',
};

const PATH_TO_STUDY_TAB: Record<string, StudyNavTab> = Object.fromEntries(
  Object.entries(STUDY_TAB_PATHS).map(([tab, path]) => [path, tab as StudyNavTab])
);

export function studyTabToPath(tab: StudyNavTab): string {
  return STUDY_TAB_PATHS[tab] ?? '/dashboard';
}

export function pathnameToStudyTab(pathname: string): StudyNavTab {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (PATH_TO_STUDY_TAB[clean]) {
    return PATH_TO_STUDY_TAB[clean];
  }
  const segmentMatch = Object.entries(PATH_TO_STUDY_TAB).find(
    ([path]) => clean.startsWith(`${path}/`)
  );
  if (segmentMatch) return segmentMatch[1];
  return 'dashboard';
}

export function isOnboardingPath(pathname: string): boolean {
  return pathname === '/onboarding' || pathname.startsWith('/onboarding/');
}

## 1. Infrastructure

- [x] 1.1 `lib/i18n` (translate, plural, number format), provider, cookie, `<html lang>`, page metadata helper
- [x] 1.2 Sidebar language switcher
- [x] 1.3 Coverage test (literal keys, placeholders)

## 2. Translate screens

- [x] 2.1 Sidebar, workspace titles, endgames
- [x] 2.2 Repertoire, library, lessons, explorer
- [x] 2.3 Scout, dossier, games, statistics, mistakes
- [x] 2.4 Puzzles, leaderboard, achievements, onboarding, modals, admin, error pages
- [x] 2.5 Messages built in `lib/` (advice, coverage, labels)

## Notes
- 2026-12-09 claude: infra done; translating screens in order of 2.x
- 2026-12-09 claude: scout report and dossier translated (report.ts, ScoutReport, ScoutReportSections); next: filters callers, statistics, games, explorer; open: none
- 2026-12-09 claude: games + statistics translated; fixed there: games time-control filter (compared '300+0' to 'blitz'), rating chart now one account at a time (badges were inert), removed fake App Store/Play footer, dead Premium button and 'open a row' copy on non-interactive rows; next: explorer, review, onboarding, modals
- 2026-12-09 claude: game review translated; move comments are now built at render time from engine facts (lib/chess/moveComment.ts) instead of invented narratives; dropped the unused summaryComment and the 'Standard Opening' placeholder name
- 2026-12-09 claude: 2.2–2.5 done: lessons, SRS settings, line graph, chapters, library (with Vietnamese course descriptions and all 119 idea comments, applied when a course is copied), leaderboard, achievements, admin, route titles, error pages; counts use the locale's digit grouping; 'Review' always means a drill review (sidebar group renamed Analysis). Checked in the browser at 1400 and 390 px in both languages. Fixed on the way: SRS strict-grading copy, chapters sidebar 12-line cap and nonexistent Auto-fill button, '1. e4' placeholder breadcrumb, wrong route descriptions. Next: archive after review; open: none
- 2026-12-09 claude: owner kept Vietnamese as the default; language and theme moved into one settings menu (gear in the sidebar footer), sidebar tightened so it fits a 720px-tall screen without scrolling; rating is always 'Elo' in Vietnamese (never 'điểm'); move-classification icon labels translated; pawn written 'Tốt' consistently; several stiff phrasings reworded. Next: archive after review; open: none

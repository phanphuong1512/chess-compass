## 1. Scoresheet scan
- [x] 1.1 Resolver and text reader in `lib/scoresheet` with tests on a real game
- [x] 1.2 Migration 0014, scan count, free limit, pricing row
- [x] 1.3 `/api/scoresheet` with the `AI` binding
- [x] 1.4 Dialog in Games: photo or text, check cells, details, save and review
## 2. Coach
- [x] 2.1 `mistakeThemes.ts` and `coach.ts` with tests
- [x] 2.2 Coach panel in the review
## 3. Practice and statistics
- [x] 3.1 Dexie version 3, mistake schedule, due mistakes in Mistake review and the dashboard
- [x] 3.2 Skill profile with tests, panel in Statistics
## 4. Opponents
- [x] 4.1 Game plan by colour and phase in Scout
- [x] 4.2 chess-results.com route and source
## 5. Finish
- [x] 5.1 Vietnamese strings, `npm run check`
- [x] 5.2 Browser check at desktop and mobile width
- [x] 5.3 Release: apply 0014 remotely, then `main` (owner)

## Notes
- 2027-01-02 claude: 1.1–5.2 done and pushed to claude/awesome-pasteur-563zu2; next: 5.3 (owner): apply 0014 remotely BEFORE main, because account deletion reads the new table. Not checked: the live photo model with full-size photos and struck rows through /api/scoresheet. Left out: 7-day trial, per-cell photo crops, schedule across devices, search by tournament number. open: none
- 2027-01-02 claude: owner asked to release; 0014 and 0015 applied remotely and recorded in d1_migrations before main was pushed.

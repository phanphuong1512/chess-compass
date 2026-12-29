## 1. Import

- [x] 1.1 `lib/api/gameMapping.ts`: drop unfinished, variant, From Position, custom-start and AI games; correct results
- [x] 1.2 Lichess and Chess.com clients use it; tests in `lib/api/__tests__/gameMapping.test.ts`
- [x] 1.3 Scout index: skip unknown results, deepest opening name, ECO URL fallback, rated and after-game rating
- [x] 1.4 Latest rating from the main speed, newest rated game first (Lichess: profile rating)

## 2. Lichess model

- [x] 2.1 `lib/chess/lichessModel.ts`: win %, judgements (cp and mate), move/game accuracy, divider; tests
- [x] 2.2 Dossier facts: Lichess judgements (platform's when present), divider phases, accuracy fallback, mate-in-0 handling
- [x] 2.3 Mistake review uses the same judgement and phases
- [x] 2.4 Clock: the first own move is free everywhere; book exit = floor(depth / 2) + 1 everywhere
- [x] 2.5 Game review phases use the divider

## 3. Rankings

- [x] 3.1 Shrunk score for exploit/avoid, structures, nemesis/prey and target lines
- [x] 3.2 Anonymous players are not rivals; tilt and time-of-day use exact start times only

## 4. Statistics page

- [x] 4.1 `lib/chess/personalStats.ts` (filters, opening names, rating series, accuracy, counts) with tests
- [x] 4.2 Filters apply; repertoire walk drives the cards and prep figures; real rating chart and accuracy
- [x] 4.3 Checked in the browser at desktop and mobile width

## 5. Check

- [x] 5.1 Delta specs for opponent-dossier, mistake-review and personal-statistics; `npm run check`

## Notes
- 2026-12-09 claude: all tasks done (import filter, Lichess model, rankings, Statistics page); next: review, merge, archive; open: GamesDashboard still has its own time-class matching (not audited)
- 2026-12-10 claude: synced the "Opening exploit and avoid lists" delta with the archived fix-scout-consistency (shared opening rule, "Strong player with no outlier" scenario) so archiving this change does not undo it; open: none

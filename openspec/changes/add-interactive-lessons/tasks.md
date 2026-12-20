## 1. Engine

- [ ] 1.1 `lib/lesson/engine.ts` reducer + tests (expect, reply, accept, wrong, back, restart, old-step adapter)
- [ ] 1.2 "reach" goal check for exercises + tests

## 2. Board and UI

- [ ] 2.1 `ChessBoard`: square tints and four arrow brushes
- [ ] 2.2 Lesson panel: section list, step card, live board on `expect`, Wrong / Alternative badges
- [ ] 2.3 Exercise sections run the existing drill; section ticks in endgame progress
- [ ] 2.4 Mobile layout

## 3. Content

- [ ] 3.1 Course "Mate with knight and bishop": theory sections + 3 exercises (en + vi)
- [ ] 3.2 Script: add `expect` to old steps with a single legal arrow; review the diff
- [ ] 3.3 `scripts/endgame/verify.ts` checks every `expect` / `reply` / `accept`

## 4. Verify

- [ ] 4.1 Browser check at desktop and mobile width; `npm run check`

## Notes

- 2026-12-20 claude: proposal written for owner review; depends on add-line-move-feedback. open: which courses after knight-and-bishop (proposed: Lucena, Philidor, opposition)?

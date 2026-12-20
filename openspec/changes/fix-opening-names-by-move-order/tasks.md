## 1. Naming by move order

- [x] 1.1 Chapter training filters by exact line (`lineKey`, `filterLessonLines`) with a test
- [x] 1.2 `openingPath.ts` names lines by opening family and move order (setup moves before ply 6, prefix families, foreign English guard)
- [x] 1.3 Chapters, variations, sidebar branches and lessons use it; tests (Slav, Réti, Orthodox, Agincourt, Nimzo-Indian, Grünfeld, King's Gambit)

## 2. Fewer, clearer chapters

- [x] 2.1 Merge chapters under 5 lines (`chapterNaming.ts`); family in the title when families are mixed; group by family
- [x] 2.2 "The position now matches the {opening}." transposition note in lessons, Vietnamese translation

## 3. Library

- [x] 3.1 `build.ts` / `scripts/library/chapters.ts` names chapters with the same shared `nameChapters` logic
- [x] 3.2 `rechapter.ts` re-chapters the generated courses offline; regenerated all courses; library tests pass

## 4. Done

- [x] 4.1 `npm run check` passes (`typecheck`, 470 tests, `openspec validate --all --strict`)
- [ ] 4.2 Opened a Slav / Queen's Gambit course in the browser

## Notes
- 2026-12-18 antigravity: finished 1.1–4.1 (`npm run check` passes after final edit); next: 4.2 browser check if needed; open: none
- 2026-12-20 antigravity: rebased onto main (`9b9168b`), resolved merge conflicts with `unify-free-learning-cap`, verified `npm run check` (483/483 tests, 41/41 specs), pushed to `origin/main`; next: 4.2 browser spot-check if needed; open: none

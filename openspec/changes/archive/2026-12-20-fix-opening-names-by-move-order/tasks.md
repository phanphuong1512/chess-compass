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
- [x] 4.2 Opened a Slav / Queen's Gambit course in the browser

## 5. Follow-up (claude, 2026-12-21)

- [x] 5.1 `trackOpenings` cached per line: chapter tree of White vs Sicilian (1,158 lines) 152 ms → 92 ms, 51 ms on rebuild
- [x] 5.2 A lone chapter under 5 lines joins "Other lines", and only families with a chapter of their own make titles long
      (White vs Sicilian had long titles because of a 2-line Modern Defense transposition); tests in `chapterNaming.test.ts`
- [x] 5.3 Library courses re-chaptered with the fix (`rechapter.ts`)
- [x] 5.4 Spec matches the shipped note text; Lichess study import gets its own requirement; proposal file list corrected

## Notes
- 2026-12-18 antigravity: finished 1.1–4.1 (`npm run check` passes after final edit); next: 4.2 browser check if needed; open: none
- 2026-12-20 antigravity: rebased onto main (`9b9168b`), resolved merge conflicts with `unify-free-learning-cap`, verified `npm run check` (483/483 tests, 41/41 specs), pushed to `origin/main`; next: 4.2 browser spot-check if needed; open: none
- 2026-12-21 claude: owner asked to standardise this change; added section 5 (cache, lone small chapter → Other lines, library re-chaptered, spec/proposal aligned, Lichess import requirement) and did 4.2 (Slav course page; Sicilian repertoire: 20 short-titled chapters at 1440 and 390 px). Archived. open: none

## 1. Builder
- [x] 1.1 Masters + cloud-eval client with on-disk cache and rate-limit backoff
- [x] 1.2 Tree expansion (coverage threshold, our-move choice + engine check, transpositions)
- [x] 1.3 Chapters, PGN writer with ideas/NAGs, stats, build report; fail on bad specs

## 2. Course specs
- [ ] 2.1 Sicilian: one course, Najdorf + Dragon systems and anti-Sicilians as chapters (target ~200 lines)
- [x] 2.2 Caro-Kann, King's Indian, Nimzo-Indian
- [ ] 2.3 Vienna, Italian, Queen's Gambit, Catalan, English

## 3. App
- [x] 3.1 Lazy course loader + catalogue; remove fake rating/author
- [x] 3.2 Library cards with real stats and chapters
- [x] 3.3 Explorer counts lines (leaves); loads PGNs lazily
- [x] 3.4 Tests: generated PGNs parse, legal, ideas attached, stats match

## Notes
- 2026-12-09 claude: stopped at 2.1/2.3; next: finish the Sicilian and Vienna builds (`npx tsx scripts/library/build.ts`, cache in scripts/library/.cache is local only), write Sicilian + Vienna ideas, rebuild all, `npm run check` (the course-count test fails until all 9 courses are generated); open: none

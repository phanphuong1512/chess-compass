## 1. Library

- [x] 1.1 `lib/chess/library/access.ts`: chapterAccess, filterPgnByChapters, librarySections + tests
- [x] 1.2 LibraryView: rows, search grid, course page with About / Chapters / Feedback tabs
- [x] 1.3 Free accounts copy only the free chapters; locked chapters link to /pricing

## 2. My Repertoire

- [x] 2.1 `lib/chess/repertoireOrder.ts`: applyOrder, moveBefore, moveBy, repertoireThumbnail + tests
- [x] 2.2 RepertoireCard with ring, menu and drag grip; order saved per user
- [x] 2.3 PremiumBanner for free-plan accounts

## 3. Pricing

- [x] 3.1 4/6 split, highlighted Premium column, current plan marked, library row
- [x] 3.2 Prices 1k lower; tests and docs updated
- [x] 3.3 Checkout paid state redesigned

## Notes

- 2026-12-12 claude: done; checked /library, a course page, /repertoire, /pricing and the paid dialog at 1440 and 390 px. open: the owner's later request (chapter names with the opening name, e.g. "3.c3 (Botvinnik–Carls)", read mode, training options) is the next change.
- 2026-12-12 claude: archived before remove-library-chapter-gate, which retires the free-chapter requirement (owner: every chapter free, keep only the 500-line cap). open: none

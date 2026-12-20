## 1. Rule

- [x] 1.1 `lib/billing/learnCap.ts`: count learned lines across repertoires, allowance, session cap; tests
- [x] 1.2 Gate Learn in `StudyWorkspace.handleStartTrainingWithMode`; route the board / repertoire /
      detail "start training" buttons through it; `LessonSession` takes `newLineAllowance`
- [x] 1.3 Remove the positional chapter lock from `ChapterBrowser`
- [x] 1.4 Remove the dead server line cap (`enforceLineLimit`, `getLineCount`, `lib/billing/lines.ts`)

## 2. UI

- [x] 2.1 Sidebar plan block and Settings → Billing: "Lines learned" from the local count
- [x] 2.2 Upgrade dialog, pricing table and Premium highlights copy (en + vi)
- [x] 2.3 Checked in the browser at desktop and mobile width

## 3. Specs

- [x] 3.1 opening-library and premium-billing deltas; add-premium-payments delta and note updated

## Notes

- 2026-12-20 claude: owner asked to check e9d0cd5's chapter gate against the intent "import everything,
  lock lines once more than 200 are learned", approve it and make code and spec agree. Done as above;
  open: none

## 1. Pure Domain Logic & Tests

- [x] 1.1 `lib/chess/scoreFormat.ts` + tests for explicit chess points & score percentage formatting
- [x] 1.2 `lib/chess/builderArrows.ts` + tests for most-popular and highest-win-rate arrow selection and deduplication
- [x] 1.3 `lib/chess/lineConcepts.ts` + tests for curated ECO & fallback pawn-structure attack/defense concepts for both sides

## 2. UI & Mobile Lite Integration

- [x] 2.1 Clearer score/unit formatting in `ResultBar`, `ScoutReport`, and `OnboardingView`
- [x] 2.2 On-arrow `%` badges in `ChessBoard.tsx` and arrow layer toggles in `StudyWorkspace.tsx`
- [x] 2.3 `components/study/LineConceptsCard.tsx` integrated into `ChessbookBuilderPanel.tsx`
- [x] 2.4 Mobile Lite defaults in `useStockfishLive.ts`, unmounted desktop panels on mobile in `StudyWorkspace.tsx`, and `app/manifest.ts` PWA manifest
- [x] 2.5 Vietnamese translations in `lib/i18n/vi.ts`

## 3. Verify & Archive

- [x] 3.1 `npm run check` and `npm run build:next` pass
- [x] 3.2 Archive OpenSpec change and push to `origin/main`

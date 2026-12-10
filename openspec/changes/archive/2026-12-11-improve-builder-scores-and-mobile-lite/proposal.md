## Why

Real user feedback highlighted four high-impact usability gaps:
1. Percentage figures across Scout, Onboarding and charts lacked explicit points/units and had low contrast, making it ambiguous whether a `%` meant win rate, chess score, or a 0–100 rating.
2. On mobile phones, the app ran live Stockfish WASM automatically and mounted desktop-only dock/chapter panels, making mobile browsing heavy.
3. While building a repertoire, players wanted toggleable board arrows for the **most popular** move and the **highest win-rate** move, with the win/score percentage printed directly on the arrows.
4. For every line, players wanted clear **attacking and defensive concepts for both White and Black**, not just engine numbers.

## What Changes

- **Clear scores & units**: `ResultBar`, Scout player card (`Overall` & 4 dimensions), and Onboarding insights display explicit concrete points (`points/games`) alongside labelled percentages (`% score`) or `/100` scale denominators with stronger text contrast.
- **Builder arrow options & on-arrow win% badges**: Add pure `lib/chess/builderArrows.ts` + arrow visibility toggles (`Most popular`, `Highest win rate`, `My repertoire`, `Engine`) and an on-board SVG/HTML badge overlay in `ChessBoard.tsx` showing the win/score `%` directly along each arrow.
- **Attack & defense concepts for both sides**: Add pure `lib/chess/lineConcepts.ts` combining curated ECO opening concepts with automatic pawn-structure & position fallbacks (`pawnStructure.ts` + `chess.js`), rendered in `components/study/LineConceptsCard.tsx` inside the repertoire builder.
- **Mobile Lite + PWA**: Default live Stockfish WASM off on mobile viewports (`< 768px`) when no user preference is saved, avoid mounting hidden desktop-only study panels on mobile, and add a Next.js 16 `app/manifest.ts` PWA manifest.

## Capabilities

### New Capabilities

- `line-concepts`: Attacking and defensive strategic plans for both White and Black on any repertoire line.
- `mobile-lite`: Low-weight mobile defaults (no auto-WASM, unmounted desktop panels) and standalone PWA manifest.

### Modified Capabilities

- `chess-board`: Optional on-arrow percentage badges and builder arrow layer toggles (most popular, highest win rate, repertoire, engine).
- `opponent-dossier`: Explicit `/100` scale and concrete `points/games` score labels on player card and result bars.

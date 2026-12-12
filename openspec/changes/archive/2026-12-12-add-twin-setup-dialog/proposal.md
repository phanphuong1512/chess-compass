## Why
The owner found the Twin game board too small and asked for a setup step like other sites (your color: White / Random / Black;
strength around their real level), the Twin banner under the report's player card, and boards without a frame around them.

## What Changes
- "Play the Twin" opens a setup dialog: side (White, Random, Black) and strength from −300 to +300 Elo around their level
  in 100 steps. A changed strength uses the rating error model at that rating; the real level keeps their measured errors.
- The game dialog is wider and the board takes the height the screen allows.
- The Twin banner is the bottom strip of the report's player card instead of a card above it.
- The main board has no rounded frame, ring or shadow around it.

## Impact
`components/study/TwinSetupDialog.tsx`, `TwinBanner.tsx`, `SparringDialog.tsx`, `ScoutReport.tsx`, `ScoutView.tsx`, `ChessBoard.tsx`, `lib/i18n/vi.ts`.

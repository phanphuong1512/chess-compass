## Why

The scout page only spoke to someone preparing against an opponent, coloured the
opponent's wins red (bad for you), and left the reader to draw conclusions from many
numbers. Players also want to scout themselves to find their own leaks.

## What Changes

- Rename the sidebar entry "Opponent Scout" to "Scout".
- Add two modes over the same dossier: Hunter mode (prepare for an opponent) and
  Self-analysis (find your own leaks). Scouting your own username switches to
  Self-analysis; the choice is remembered.
- Result colours are always the scouted player's: wins green, draws grey, losses red.
- Add plain-language conclusions: a one-sentence headline, five verdicts (openings,
  accuracy, clock, nerves, endgames) and a "What this says" list at the top of each
  section, worded for the chosen mode.
- Self-analysis gets its own ranked improvement plan.
- The app opens in the dark theme unless the user picked light.
- Everything stays free: no plan, lock or blur.

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `opponent-dossier`: sidebar entry name, modes, colours, conclusions.

## Impact

- `lib/chess/dossier/insights.ts` (new, pure, tested)
- `components/study/OpponentDossierModal.tsx`, `ScoutView.tsx`, `StudySidebar.tsx`, `app/page.tsx`, `app/layout.tsx`
- No storage, API or schema change.

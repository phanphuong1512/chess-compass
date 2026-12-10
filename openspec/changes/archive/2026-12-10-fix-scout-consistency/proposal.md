## Why

The owner noticed hikaru's report said "their weak spot is the opening" while "Their weak openings" said "No major leaks". The headline used one rule (10 points under the colour average, both colours) and the list another (8 points, only the colour shown, which opened on White while the leak was on Black). An audit of the whole Scout report found the same kind of split elsewhere: the plan, the verdicts, the psychology radar and the dossier modal each had their own thresholds, so the report could call the clock a strength while the plan said "play on the clock", or say "keep pieces on, they are strong in endgames" while the endgame verdict was "close to overall score". Family names were also split ("Caro-Kann" and "Caro-Kann Defense") because hand-written opening lines did not use the ECO family names.

## What Changes

- New `lib/chess/dossier/rules.ts`: every threshold behind a judgement lives there once. Verdicts and sentences (`insights.ts`), the game plan and exploit/avoid lists (`index.ts`), the player card and psychology radar (`report.ts`) and the dossier modal all call it.
- An opening is a weak spot when it scores 10 points under the player's average with that colour, or under 40%; a strength when 10 points over. The list, the verdict, the headline and the plan use this.
- The openings section opens on the colour the headline talks about; when the shown colour has none, it says so and links to the other colour; when the opening verdict comes from repeated mistakes, it says so.
- Losses on time count only from 3 such losses; when they do, the clock cannot be a strength (and is a leak even without clock data). Tilt needs 8 games after a loss everywhere. Endgame plan items follow the endgame verdict (relative to the overall score). Conversion and comeback need 5 chances everywhere.
- A plan item for "time trouble costs them points" backs the clock verdict when it rests on that drop.
- Hand-written opening lines use ECO family names; a test keeps it that way.
- Games list: an unknown time control shows "–" instead of an invented "5 min".

## Impact

- `lib/chess/dossier/{rules,insights,index,report}.ts`, `lib/chess/openings.ts`, `components/study/{ScoutReport,OpponentDossierModal,GamesDashboard}.tsx`, `lib/i18n/vi.ts`, tests.
- No schema, API or storage change.

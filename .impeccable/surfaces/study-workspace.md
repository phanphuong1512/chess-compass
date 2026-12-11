---
version: 1
slug: "study-workspace"
primary_target: "components/study/StudyWorkspace.tsx"
related_targets: ["app/(workspace)", "components/study"]
---

# Study workspace (app shell, all study views)

Scope: the study app across `app/(workspace)/*` (`/onboarding`, `/repertoire`, `/scout`, `/explorer`, `/library`, `/mistakes`, `/puzzles`, `/games`, `/statistics`, `/leaderboard`, `/achievements`). Mode: Operate.

Audience and job: club and tournament players (1200–2400) preparing before a game, reviewing right after one, and drilling daily. They come to find what to study next and to read an opponent fast; numbers must be glanceable, lines must be playable.

Constraints: commercial product, but no paid plan exists yet, so no paywall, price or upsell surfaces until a change adds one; sign-in prompts are allowed (saved study data and deeper Scout sections need a Google account); Google-only auth; chessground boards stay; every view usable at 390px.

## Direction contract

THESIS: The workspace reads like a well-kept tournament scoresheet: numbered move rows, results written as 1, ½, 0, and a highlighter on the move that matters. It refuses the dark dashboard of identical glowing cards with one amber accent.

OWN-WORLD: Scoresheet paper ground (cool white, light) or carbon copy (deep blue-black, dark), ballpoint-blue ink for every interactive and brand element, a canary highlighter for the one move or figure that needs attention, a deep ink-blue rail for navigation. Archivo with its width axis: semi-condensed for headings and figures, normal for text. Results always in a fixed trio: win green, draw slate, loss red.

STORY: The player sees what is due, what their games say, and how an opponent loses, as charts first and sentences second, then plays the line from a numbered move sheet straight into a repertoire.

FIRST VIEWPORT: Ink-blue rail left with plain nav. Main column: a title row with one primary action; below it the view's key figures as a row of charts (result bars, distributions), then the working list. In Scout: opponent header with a W/D/L bar per colour, a chart grid (repertoire tree bars, clock and phase charts), then the move sheet of target lines with highlighted deviation moves.

FORM: Tournament scoresheet, candidate 4 of 7 on the grounded list. seed:90031dda718b30fd

Signature interaction: every move line is a move sheet (No. | White | Black) where the key move carries the canary highlighter mark; hovering a row previews it on a mini diagram.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Finish review (2026-12-09)

- Verdict: ship. Scoresheet direction applied app-wide in Paper and Carbon themes.
- Checked with Playwright at 1440 and 390 wide, both themes, every sidebar view, plus the scout dossier on a synthetic fixture.
- `impeccable detect`: no slop patterns; the remaining advisories were off-ramp font sizes, now normalised to the DESIGN.md ramp (11px floor).
- Accessibility pass: every visible control has an accessible name; the filter selects now carry aria-labels.
- Motion pass: `transition-all` removed; no width or height animation in lists.
- Known limits: the concept roll ran without network (no challenger directions); the leaderboard still shows sample rivals, labelled as such.
- Shipping rasters: none added. The foreign logo image was removed; the board and pieces are chessground CSS/SVG.

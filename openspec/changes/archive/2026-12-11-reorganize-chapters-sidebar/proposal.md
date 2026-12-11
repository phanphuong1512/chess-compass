## Why

The chapters panel beside the board showed "Main line" and "After e5" as collapsible rows that opened
onto a flat list of every line (165 rows, with titles such as "0... a6 · 0... Ne7"). The owner asked for
those two to be plain section titles, like the app sidebar's group labels, with the main branches below
them as the rows that open.

## What Changes

- "Main line" / "After <move>" are static headings with the line count and a Train button; they no longer toggle.
- Under each heading, the lines are split at their first divergence into main branches
  ("3...Bc5 Classical Variation · 70"), biggest first. Each branch opens onto its own branches, down to
  single lines, which are labelled by their own next moves ("4...Qe7 5.O-O d6").
- A branch's opening name shows only what is new below its parent (Classical Variation → Giuoco Pianissimo).
- The highlight follows the board's move path, so a transposition no longer lights up other branches.
- Pure helper `lib/chess/sidebarBranches.ts` with tests.

## Impact

- `components/study/StudyChaptersSidebar.tsx`, new `lib/chess/sidebarBranches.ts` (+ test). No data change.

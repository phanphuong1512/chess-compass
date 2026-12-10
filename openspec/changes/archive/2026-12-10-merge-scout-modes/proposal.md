## Why

The owner noticed that Hunter mode and Self-analysis show the same report with the wording
switched between "they" and "you". Two buttons for one report add a choice without adding
information. The owner asked to remove both buttons, keep one report worded about the
scouted player ("họ" / "they"), and rename the page to "Phân tích đối thủ" in Vietnamese.

## What Changes

- Remove the Hunter mode / Self-analysis tabs and the stored mode choice; the report body
  becomes one full-width card under the player card.
- `readDossier(d, t)` drops its perspective argument: every sentence is about the scouted
  player in the third person, and the plan is the game plan (how to play against them).
- The second-person sentences, the improvement plan and their Vietnamese entries are deleted.
- Vietnamese: "Soi đối thủ" becomes "Phân tích đối thủ"; third-person sentences reworded
  ("Họ có xu hướng mất bình tĩnh sau trận thua").

## Impact

- `lib/chess/dossier/insights.ts`, `lib/chess/dossier/report.ts`, `components/study/Scout*.tsx`,
  `components/study/OpponentDossierModal.tsx`, `lib/i18n/vi.ts`.
- The `cc_scout_mode` localStorage key is no longer read.

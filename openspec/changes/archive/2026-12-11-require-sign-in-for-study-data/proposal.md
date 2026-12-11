## Why

Owner decision (commits c0cbffd, d7abfdb, f3c6339, recorded here after the fact): a user's
repertoires, drills and progress must live on the server under their Google account, never only
in one browser where clearing site data loses them. The owner also chose to keep the deeper
Scout analysis for signed-in users, as the reason to create a (free) account.

## What Changes

- Signed out, My Repertoire, Statistics and Achievements show a sign-in card instead of the view.
- Creating a repertoire, adding a library course, adding a line or a deviation to training while
  signed out starts Google sign-in instead of writing anything.
- A 401 from `/api/study/*` reads as "no data"; the browser cache is not shown to a signed-out
  visitor. Network or 5xx failures for a signed-in user still fall back to the local copy.
- Scout: a signed-out visitor sees the Openings section; the other sections render as a blurred
  preview with a sign-in prompt, and their nav entries carry a lock icon.
- Onboarding gains a Google sign-in button and a VI/EN language switch.
- PRODUCT.md and DESIGN.md: "free, nothing locked" now reads "free with a Google account: deeper
  analysis needs sign-in, never payment"; the blurred preview is the one allowed blur.

## Capabilities

### Modified Capabilities

- `data-persistence`: local-first storage applies to signed-in users; signed-out visitors keep nothing.
- `opponent-dossier`: deeper sections need sign-in.
- `auth`: study views and writes need sign-in.

## Impact

`components/study/AuthGate.tsx`, `StudyWorkspace.tsx`, `ScoutReport.tsx`, `ScoutView.tsx`,
`OnboardingView.tsx`, `lib/db/client.ts`, `lib/i18n/vi.ts`, PRODUCT.md, DESIGN.md,
`.impeccable/surfaces/study-workspace.md`. No schema or API change.

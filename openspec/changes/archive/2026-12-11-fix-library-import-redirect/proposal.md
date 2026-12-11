## Why

Adding a Library course can take a while. If the user moved to another page meanwhile, the app
jumped to the repertoire as soon as the import finished, pulling them away from what they were
doing (a change of context they did not ask for, WCAG 3.2.5). A failed import was only logged.

## What Changes

- When the import finishes and the user is still on the Library, the repertoire opens as before.
- Otherwise a notice appears in the corner ("{course} was added to your repertoires.") with an
  "Open repertoire" button; it closes by itself after 8 seconds. Nothing navigates on its own.
- A failed import shows an error notice instead of failing silently.
- New `ActionToast` component for notices of background work.

## Impact

`StudyWorkspace.tsx`, new `ActionToast.tsx`. No storage or API change.

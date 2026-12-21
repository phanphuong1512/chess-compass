## Why

Seven owner-requested commits from the Antigravity machine (2026-12-21, d8cc520..f7352d0) shipped
without a change: delete a repertoire, choose the account and speed behind "My Elo", graduate a
missed move once it is fixed, and Vietnamese wording for lines and variations. The owner asked
Claude to review them, keep what they ask for, and standardise the rest (Claude's earlier decisions
win a conflict).

## What Changes

- Delete repertoire (kept). The server delete now runs first: when it fails, the repertoire stays on
  the device and the user sees "Could not delete repertoire" (before, the device copy was removed and
  "Deleted" shown, and the next sync brought it back). Signed out, it is deleted on the device.
- My Elo picker (kept): the user can pick any linked account and Rapid/Blitz; spec updated.
- Fixed miss in a lesson (kept, changed): the card goes to review in 1 day, but no second review log
  is written, so a mistake no longer earns more XP than a correct first try.
- Vietnamese wording, as the owner set it: a line is "nhánh", a variation is "biến", in every string
  (the commits only changed the counts, leaving about a hundred strings calling a line "biến").
  "Biến" stays for engine lines (they are variations) and for the verb "biến … thành".

## Impact

lib/db/client.ts, lib/chess/lesson.ts, components/study/LessonSession.tsx, lib/i18n/vi.ts; specs
opening-explorer, srs-scheduling, repertoire-dag.

## Context
Checked before writing code (2027-01-02): chess-results.com returns PGN for a name or FIDE ID in about 1 s without a session
cookie; `@cf/google/gemma-4-26b-a4b-it` on Workers AI read 20 of 22 cells of a real handwritten sheet in 1.7 s for about 9 neurons
(10,000 a day are free). Two other vision models were slower and worse, one invented squares.

## Decisions
1. **The model only copies, the rules decide.** The vision model is asked for the literal text of each cell. A pure resolver
   (`lib/scoresheet/resolve.ts`) then runs a beam search over legal games: every cell costs as much as its text differs from the
   move, with cheap costs for shapes that look alike in handwriting (c/e, 1/7, f/6). Later moves therefore correct earlier ones.
   Alternative: let the model return a PGN. Rejected: it repairs illegal moves silently and wrongly.
2. **Status per cell**: `match` (the text is the move), `fixed` (read differently, one clear winner), `check` (another move
   explains the sheet nearly as well, or the cell could not be read). The user's own correction pins a cell and the rest is solved again.
3. **The same reader takes typed moves**, so the feature is useful signed out, offline or when the photo service is down.
4. **The coach is deterministic.** Engine lines plus board facts (`moveIdeas`), no language model: nothing illegal or invented can
   be shown, it works offline, in both languages, at no cost. "What does this threaten" is a search with the turn passed.
5. **Themes** (`mistakeThemes.ts`) are one classification shared by the coach, Mistake review and the skill profile.
6. **Skill axes** are shares, not ratings: 100 minus a scaled average loss of winning chances per move in that part of the game. An axis under its
   minimum sample is shown as "not enough games", never as a number.
7. **Scheduled mistakes live in Dexie** (`mistakeCards`, version 3) and use `scheduleReview` with the user's own settings. The card
   holds the position, so due cards open without loading any account.
   shortcut: one device only; move to D1 when people ask for it on two.
8. **Scan count in its own table** (`scoresheet_scans`): `usage_events.kind` has a CHECK that would need a table rebuild.
   Only a successful read is counted.
9. **chess-results is read by our server** (no CORS there): fixed host, validated input, size and time limits, signed-in only.

## Privacy
The photo is shrunk in the browser, sent for reading, and kept by neither the browser nor the server. The dialog says so. Scoresheets often carry
children's names: names are not asked of the model; the user types them.

## Release order
Apply migration 0014, then deploy. Without the table or the `AI` binding the photo route answers 503 and typed moves still work.

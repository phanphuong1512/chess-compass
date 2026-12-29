## Why

Commit e9d0cd5 (15/12, no change) let free accounts import a whole repertoire and locked chapters
"past 200 moves" in the chapter list, while the spec still said the 200-line cap applies when moves
are saved. The owner's intent (20/12): importing a library course without some of its chapters looks
wrong, so **every line is imported and shown, and what the free plan caps is learning: once 200 lines
are learned, Learn asks for Premium**. Checked against the code, e9d0cd5 did not implement that:

- it counted **moves** (`progress.total`), not lines, against `FREE_LIMITS.lines = 200`;
- the count restarted in **each repertoire**, so five repertoires gave five allowances;
- it locked whole chapters by **position** (chapters starting after the 200th move), whatever the user
  had learned, and the first chapter stayed open however long it was;
- only the chapter cards were gated: the variation cards, the chapter page, the chapter sidebar, the
  repertoire's Learn button and the board's Train button started Learn without any check;
- the sidebar and Settings still showed "stored lines / 200" (e.g. 1,200 / 200 after one course), and
  `/api/usage` read every move of the user on each call to count them.

## What Changes

- **Import is never capped** (already true since e9d0cd5; the dead server cap code is removed:
  `enforceLineLimit`, the `lineLimit` option, `getLineCount`, `lib/billing/lines.ts`).
- **Learning is capped on the free plan**: a line counts as learned once every move of yours on it has
  been learned (its card is no longer new). Lines are counted across all repertoires
  (`lib/billing/learnCap.ts`, same walk as the lesson's lines).
- The check runs where **every** training session starts (`handleStartTrainingWithMode`): Learn with
  0 lines left opens the upgrade dialog; with N left, the session offers only its first N new lines.
  Review and Practice are never capped. The positional chapter lock is removed from the chapter list.
- Sidebar and Settings → Billing show **Lines learned: n / 200**, counted in the browser from the graph
  it already holds (no request); `/api/usage` returns only the cap.
- Copy: the upgrade dialog, the pricing table ("Lines to learn") and Premium highlights.

## Impact

- The cap is enforced in the app, not by the API (as the scout/review counters already say: a plan
  limit, not a security boundary). Enforcing it on the server would need every card write to walk the
  user's whole graph in D1, which the Free plan's read quota cannot afford.
- Behaviour for an account already past 200 learned lines: nothing is lost; Review keeps working;
  Learn opens the upgrade dialog.
- Specs: opening-library (chapter requirement), premium-billing (new learning-cap requirement). The
  active `add-premium-payments` delta still said "500 repertoire lines … 402 from the API"; its
  Free-plan limits requirement is updated to match, with a note in its tasks.md.

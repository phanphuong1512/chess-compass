## Why
A new Vietnamese competitor (launched 2027-01-01) covers the part of chess we ignore: games played over the board. It reads
handwritten scoresheets, collects chess-results.com games, explains a game in words, maps strengths and weaknesses, drills
the player's own mistakes on a schedule and writes a game plan per colour. The owner asked (2027-01-02) for all of it here,
better and easier to use, in our own style and without copying the other product's look or wording.

## What Changes
- **Scoresheet scan**: a photo (or typed moves) becomes a PGN. Vietnamese and international piece letters, struck-out rows
  and wrongly written moves are resolved against the rules of chess; unsure cells are marked and fixed with one tap.
- **Coach in game review**: why a move was the turning point, the better move with its line, the idea to remember, and answers
  to three questions: what if I play another move, what does this threaten, what is the plan. Every line comes from the local engine.
- **Skill profile in Statistics**: six axes, three phases, and the top three strengths and weaknesses, with sample sizes.
- **Scheduled mistakes**: a mistake tried in Mistake review comes back on the spaced-repetition schedule.
- **Game plan by colour and phase in Scout**, with one headline per colour.
- **chess-results.com** as a source of games for Scout, Mistake review and the Games page.
- Free plan: 5 scoresheet scans a month (Premium: no monthly limit, 40 a day for everyone as a cost guard).

Not included: a trial period (a pricing decision for the owner), written explanations from a language model (they invent lines),
syncing scheduled mistakes between devices, photos of boards, scanning PDFs.

## Impact
Migration 0014 (additive), Dexie version 3, an `AI` binding in `wrangler.jsonc` (Workers AI), routes `/api/scoresheet` and
`/api/chess-results`, `lib/scoresheet/*`, `lib/chess/{coach,mistakeThemes,skillProfile,mistakeDeck}.ts`,
`lib/chess/dossier/battlePlan.ts`, and UI in Games, game review, Statistics, Mistake review and Scout. No new dependency.

## Why

The builder's "My Elo" was a number typed by hand (default 1,800). The owner asked for it to come from
the accounts linked in Settings.

## What Changes

- On opening the builder, "My Elo" is read from the linked accounts: Lichess before Chess.com (the move
  statistics come from the Lichess database), then the time control with the most games, skipping
  provisional Lichess ratings when a settled one exists.
- The picker shows the source ("From Lichess · name · Blitz"). Typing a number makes it "Set by hand"
  and stops the automatic update; "Use my account rating" switches back.
- Pure parsers and the choice rule in `lib/api/accountRating.ts`, with tests. Ratings are fetched from
  the public Lichess and Chess.com APIs in the browser; nothing new is stored on the server.

## Impact

- New `lib/api/accountRating.ts` (+ test); `components/study/ChessbookBuilderPanel.tsx`; Vietnamese strings.

## Classifying a move

`classifyLineMove({ fromNodeId, played, expected, edgesFrom, bookMoves })` in `lib/chess/lineMoveFeedback.ts`:

1. `played` equals the step's move (SAN or UCI) → `correct`.
2. `played` is the `san` of another edge leaving the same node in any of the user's repertoires
   (transpositions included, since nodes are positions) → `alternative`.
3. `played` is in the course's book tree for this position (library course PGN, already bundled) →
   `alternative`.
4. Otherwise → `wrong`.

No engine and no Lichess explorer call: the answer must be instant and work offline. An explorer
check ("good master move, not in your repertoire") is listed as a follow-up, not in this change.

## Display

`ChessBoard` already renders `classificationBadge` (square tint at 36% + corner glyph) for game
review. Line training passes `{ square, classification: 'correct' | 'alternative' | 'wrong' }` and the
badge switch learns the three kinds. The `okSquares` / `incorrectSquares` flashes are removed from
`LessonSession` so a move shows one signal, not two.

Timing: correct stays until the next move is made; alternative and wrong show for 900 ms, then the
position returns to before the move (the existing `flash` mechanism, longer). Input is locked while
a move is shown, as it is now.

## Rating

| Result on first try | Today | Proposed |
|---|---|---|
| correct | Good | Good |
| alternative | Again | Hard |
| wrong | Again | Again |

Reason: the user knew a real move of their repertoire; it is confusion between lines, not a gap.

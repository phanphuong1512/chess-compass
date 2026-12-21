## Why

When a learner plays the right move in a Learn / Review session, the only sign today is a faint green
tint on the two squares, gone after half a second. A wrong move flashes red and is taken back, but the
session does not tell apart a move that is simply bad from one that is a good, known move belonging to
another line of the repertoire. The owner asked (2026-12-20) for the same badge language as game
review: a mark on the destination square, drawn like the existing move-classification icons.

## What Changes

- Three new move marks for line training, drawn in the style of `components/icons/MoveClassificationIcons.tsx`
  (two stacked circles for depth, thin highlight ring, white glyph):
  - **Correct**: white check on dark green (`#81B64C` over `#3E611E`, the Best colours). The move stays
    played and the badge stays on its square until the next move.
  - **Alternative**: white forked-path glyph on a muted blue. The move is not this line's move, but it is
    a known move: it is in the user's repertoire from this position (another line), or a book move of the
    course the line came from. The move is taken back.
  - **Wrong**: white cross on red (the Blunder red). Neither the line's move nor an alternative. The move
    is taken back.
- Shown the way game review shows a grade: the destination square tinted in the badge colour and the
  badge in the square's top-right corner (`ChessBoard` `classificationBadge`), so both screens read alike.
- Taken-back moves stay visible for about 0.9 s with their badge, then the piece slides back.
- The coach feed names what happened: "Qd2 is good too, but it belongs to another line. Play this
  line's move." for an alternative; the current wording stays for a wrong move.
- Grading is unchanged except that an alternative does not count as a lapse: the card is rated as if
  the user had asked for a hint (Hard), not as a miss (Again). A wrong move still rates Again.

## Impact

- `components/icons/MoveClassificationIcons.tsx` (3 icons), `components/study/ChessBoard.tsx`
  (badge kinds), `components/study/LessonSession.tsx`, new `lib/chess/lineMoveFeedback.ts` + tests.
- No API, schema or network change: alternatives come from the graph already in memory.

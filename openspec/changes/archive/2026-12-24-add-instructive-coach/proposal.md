## Why

Owner (2026-12-24): the tick of the last right move stays on the board after it goes back to the start, the plan
arrows never seem to show at the end of a line, and the coach chat is generic.

The guided pass of Learn jumped straight to the recall pass: the tick was not cleared and the plan only showed after
the second pass. Only about 3% of moves have an author's note, so most coach messages had nothing to say. Without an
engine answer (phones never used the local one) many quiet positions had no arrows at all.

## What Changes

- The guided pass stops on the last position with the plan; "Play from memory" (or auto-next) starts the recall pass.
- The move badge belongs to the position it was played in and disappears with it.
- The coach says what each move does, read from the board (lib/chess/moveIdeas.ts), when there is no author's note.
  After a wrong move it names the punishment, if there is one, and what the right move does.
- Phones may analyse the last position of a line with the local engine, at depth 12.

## Impact

components/study/LessonSession.tsx, lib/chess/moveIdeas.ts (new), lib/chess/stockfish.ts (unused option removed),
lib/i18n/vi.ts; specs repertoire-lessons and mobile-lite. No schema change.

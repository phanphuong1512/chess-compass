## Why

The owner asked for an endgame trainer ("Tàn cuộc") with the same core behaviour as
chessendings.com: learn a position from a short lesson, then play it out against a
defender that never errs, with every mistake explained and positions revisited until mastered.

## What Changes

- New `/endgames` screen and sidebar entry (Train → Endgames / Tàn cuộc).
- Curriculum of 25 positions in 6 families (`lib/endgame/catalog.ts`), at most 7 pieces each,
  with our own lesson text in English and Vietnamese. No text or data copied from the reference site.
- Drill rules (`lib/endgame/judge.ts`, `session.ts`), behaviour reverse-engineered from the
  reference app's client code:
  - verdicts from the Lichess Syzygy tablebase (`tablebase.lichess.ovh`), called from the browser;
  - a move that lowers the result (win→draw/loss, draw→loss) is not played: it is explained, with
    arrows to moves that keep the result, and the user retries or plays it out;
  - the defender plays a best move: longest resistance when lost, a varied drawing move when drawn;
  - success: mate (win goal) or any draw end (draw goal); 160-ply cap; textbook win (Q/R vs bare king)
    and a draw after 8 accurate defensive moves can be claimed;
  - a hint, a take-back or a mistake makes the run "assisted": it reaches the goal but does not count.
- Mastery (`lib/endgame/progress.ts`): clean run → solved; clean again ≥2 days later → confirmed;
  again ≥7 days later → mastered; a failed run puts the position on "to revisit". Stored in localStorage.
- `ChessBoard` gains a `circles` prop for lesson highlights.

Out of scope: XP, ratings, time trials, voice coach, paid tiers, positions over 7 pieces, server sync of progress.

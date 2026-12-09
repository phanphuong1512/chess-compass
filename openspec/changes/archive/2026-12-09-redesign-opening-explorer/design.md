## Decisions

- **Own position state.** The explorer keeps a root FEN, a move list and a cursor. It never
  calls the repertoire move handler, so exploring cannot add moves to a repertoire.
- **Lines are the unit.** Repertoire lines come from `extractRepertoireLines` for each
  repertoire of the chosen colour. Everything else (moves here, list, ring chart) is
  derived from the lines that pass through the position.
- **Review status per line** from the cards on its positions: not learned until every card
  has a review; then never missed (0 lapses), shaky (pass rate 60%+) or weak (< 60%).
  Branch figures in the ring chart count each position once, however many lines share it.
- **Database** reuses the Lichess client and the offline master book; a token form appears
  only when Lichess needs one.
- **Ring chart** is plain SVG: one ring per ply, arc width proportional to lines, keyboard
  focusable arcs with labels; the list view stays the accessible default.

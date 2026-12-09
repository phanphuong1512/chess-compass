## Why

The owner found Scout's figures "not quite accurate" and asked for them to be pushed as far as they
can go. An audit against Lichess's own source (scalachess `Divider`, lila `Advice` and
`AccuracyPercent`) and the platform APIs found real errors, not only rounding:

- Aborted, unstarted and unfinished Lichess games counted as draws; Chess.com games with an unknown
  result counted as losses; Chess960, From Position, Chess.com variants and games against the Lichess
  AI were analysed as normal chess.
- Errors were judged at 10 / 15 / 30 win% points, twice Lichess's 5 / 10 / 15, so Scout showed about
  half the mistakes Lichess shows for the same game. Lichess's own judgements in the export were
  ignored, mates counted as 100 % instead of the ±1000 cp cap, and missed or allowed mates were not
  judged the Lichess way.
- Phases were "first 24 plies" and "≤ 26 points of pieces"; Lichess splits games by development,
  piece count and how mixed the armies are.
- The first move's clock reading was charged as thinking time (or not) depending on the report, so
  the time report and the dossier disagreed; the two book-exit figures used different formulas.
- Chess.com games took the first, shallowest opening name ("Sicilian Defense" instead of the Najdorf).
- Latest rating came from the newest game of any speed (Chess.com) or the first ticked speed
  (Lichess), not the player's main speed; casual games could set it.
- Lists ranked by raw score, so 2 games at 0 % outranked 12 games at 20 %; "Anonymous" Lichess
  players were grouped as one rival; games without an exact start time could be treated as played
  "right after" a loss.
- Games with evaluations but no platform accuracy had no accuracy at all.

## What Changes

- New `lib/chess/lichessModel.ts`: win %, move judgements, move and game accuracy and the phase
  divider, ported from Lichess so the numbers match lichess.org.
- New `lib/api/gameMapping.ts` (used by both API clients): only finished standard games between
  people are imported, with the right result.
- Dossier facts and Mistake review judge moves with Lichess's judgement when the export carries it,
  else with Lichess's rules; phases use the divider; accuracy falls back to the Lichess formula;
  the clock rule (first move free) is shared by every clock figure; book exit is one formula.
- Opening name = deepest named position (Chess.com), ECO URL as fallback; latest rating = newest
  rated game in the main speed (Lichess: the profile rating for that speed); per-speed ratings in the
  player card prefer rated games and the after-game rating.
- Exploit/avoid, structures, nemesis/prey and target-line choices are ordered by a score shrunk
  toward the player's average (4 pseudo-games); the raw score is still what is shown.
- Game review's phase split (`detectGamePhases`) uses the same divider.

- Statistics page (`lib/chess/personalStats.ts`): its filters did nothing, the rating chart and its
  axis labels were drawn by hand, accuracy ("90 % over 1 game"), blunders and "6 games could not be
  matched" were fixed text, Chess.com openings were named after the event ("Live Chess"), "in book"
  was a substring search of the PGN and prep depth a made-up formula. All of these are now computed
  from the filtered games and a walk through the repertoire.

No new dependency. `types/chess.ts` is not touched.

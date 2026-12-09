## Context

The dossier (`lib/chess/dossier`) already holds every figure. What was missing is a
reading of those figures, and a second reader: the player themselves.

## Decisions

- **One dossier, two readings.** `readDossier(dossier, perspective)` returns the
  headline, five profile verdicts, per-section insights and a plan. Hunter mode keeps the
  existing game plan; Self-analysis builds an improvement plan from the same thresholds.
- **Tone belongs to the scouted player.** An insight is `good` or `bad` for the person
  whose games these are, in both modes; only the wording changes ("they" / "you"). The UI
  maps good to green and bad to red, so the colours never flip with the mode.
- **Verdicts are comparisons, not invented ratings.** Each verdict compares a subset with
  the player's own average (for example score after a loss vs overall) and shows the
  figure it rests on. Without data the verdict is "No data", never a guess.
- **Plan actions use neutral ink**, because they are things the reader does, not results.

## Thresholds

Opening: 10+ points off the colour average with at least `minGames` games. Clock: time
trouble in 25%+ of games or a 10+ point drop in it is a leak; 10% or less is a strength.
Nerves: 8+ points below overall in the game after a loss, or a 12+ point fade after game 3
of a session, is a leak. Endgames: 8+ below overall is a leak, 5+ above is a strength.
Accuracy: converting under 60% of winning positions, or saving 10% or less of losing ones,
is a leak; converting 80%+ is a strength.

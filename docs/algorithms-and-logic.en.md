# Chess Compass — Core Algorithms & Logic

This document describes the core algorithms and system logic powering **Chess Compass**, intended for technical discussions and client/product walkthroughs.

---

## 1. Transposition-Aware Opening Repertoire (DAG)

- **Source files**: `lib/chess/dag.ts`, `lib/chess/pgnParser.ts`, `lib/chess/chapterTree.ts`
- **Problem solved**: In chess, different move orders frequently reach the **exact same board position** (*transpositions*). Traditional PGN trees duplicate these branches, forcing learners to study identical positions multiple times.
- **How it works**:
  - Every position is normalized into a **4-field FEN** (`piece placement`, `active color`, `castling`, `en passant`) as its node ID (`nodeId`) in a Directed Acyclic Graph (**DAG**).
  - Moves are stored as directed edges (`fromNodeId → toNodeId`) scoped to `repertoireId`, carrying `san`, `uci`, and `annotation`.
  - When importing a PGN or a Library course, identical positions merge automatically and lines are grouped into **Chapters** by ECO opening name (`lib/chess/openings.ts`, 3,865+ ECO lines).
  - When persisting to **Cloudflare D1**, large imports are automatically chunked into **150-move batches** (`batchRecordMovesInD1` in `lib/db/client.ts`) for reliability and speed.

---

## 2. Spaced-Repetition Scheduler (FSRS-6)

- **Source file**: `lib/fsrs/scheduler.ts`
- **How it works**:
  - Each drillable position in a repertoire corresponds to an SRS `Card` tracking `stability`, `difficulty`, `reps`, `lapses`, `state` (`New`, `Learning`, `Review`, `Relearning`), and `due`.
  - During **Learn** and **Review** sessions:
    - Correct on first try → `Good` (increases `stability` and interval).
    - Hint used → `Hard`.
    - Wrong move → `Again` (increments `lapses` and schedules an early re-queue).
  - **Free vs. Pro gating**:
    - Free users can import **100% of any opening book** and inspect all chapters/variations.
    - Free users can study/review up to the first **200 moves** (`FREE_LIMITS.lines = 200`); clicking Learn/Review on chapters beyond that limit opens the upgrade dialog.

---

## 3. Multi-Tier Stockfish Engine Architecture

- **Source files**: `lib/chess/stockfish.ts`, `services/stockfish/server.mjs`
- **Evaluation priority order** (`evaluateFenWithStockfish` & `evaluateBatchWithStockfish`):
  1. **Lichess Cloud Eval** (MultiPV = 3): instant cache hits for common opening/early-middlegame positions.
  2. **Railway Stockfish NNUE Cloud** (`POST /eval`, `POST /eval-batch`): multi-threaded native C++ Stockfish microservice (`Threads=2`, `Hash=256MB`) for fast evaluation of uncached middlegame and endgame positions.
  3. **`stockfish-19-lite` WASM**: in-browser fallback if cloud endpoints are unreachable or offline.

---

## 4. Move Grading & Game Review

- **Source files**: `lib/chess/moveGrading.ts`, `lib/chess/gameReview.ts`
- **Win-probability conversion (`Win%`)**:
  - Centipawns (`cp`) or mate scores (`mate`) are converted to winning chances via the logistic curve:
    $$\text{WinChances}(cp) = \frac{2}{1 + e^{-0.00368208 \cdot cp}} - 1$$
  - Win-chance drop after a move: $\text{drop} = \max(0, \text{Win\%}_{\text{before}} - \text{Win\%}_{\text{after}})$.
- **Classification thresholds**:
  - `Forced`: Only 1 legal move available.
  - `Book`: Matches opening book and $\text{drop} \le 2.5\%$.
  - `Best`: Matches engine's `#1` move (`top1`) or delivers immediate checkmate.
  - `Excellent`: $\text{drop} < 2\%$ (or preserves forced mate within $\le \text{bestMate} + 1$).
  - `Good`: $2\% \le \text{drop} < 5\%$.
  - `Inaccuracy`: $5\% \le \text{drop} < 10\%$.
  - `Mistake`: $10\% \le \text{drop} < 20\%$.
  - `Blunder`: $\text{drop} \ge 20\%$ (unless the resulting position is still overwhelmingly winning $\ge +600\text{ cp}$, downgraded to `Good`, or already lost $\le -600\text{ cp}$ beforehand, downgraded to `Mistake`).
  - `Miss`: Opponent just played a `Mistake`/`Blunder` offering $\ge 150\text{ cp}$ advantage, and the player missed it with $\text{drop} \ge 10\%$.
- **Game Accuracy (`Accuracy%`)**: Combines a volatility-weighted mean and a harmonic mean of per-move accuracies so a major collapse is not masked by routine moves.

---

## 5. Repertoire Matching & Mistake Review

- **Game-to-repertoire matching** (`lib/chess/repertoireWalk.ts`):
  - Walks each played game ply-by-ply through all user repertoires of that color and selects the longest match.
  - **Minimum match threshold**: requires at least **3 plies** for **White** repertoires (e.g., `1. e4 e5 2. Nc3` for Vienna Game) and **2 plies** for **Black** repertoires (e.g., `1. e4 c6` for Caro-Kann), preventing `1. e4` alone from misclassifying unrelated openings.
- **Flexible Mistake Review** (`lib/chess/mistakes.ts`, `MistakeReviewView.tsx`, `RetryMistakes.tsx`):
  - Queries **MultiPV = 3** from Stockfish for the position before the mistake.
  - Accepts **any move graded `Excellent` or better** (`Best`, `Brilliant`, `Great`, `Excellent` — i.e., $\text{drop} < 2\%$ or equivalent mate preservation), while rejecting normal `Good` moves ($\text{drop} \ge 2\%$) and worse.
  - If all top 3 PV lines are `Excellent`, any 4th legal move played is also evaluated on demand and accepted if it meets the $\text{drop} < 2\%$ bar.

---

## 6. Opponent Scouting & Dossier

- **Source files**: `lib/api/lichess.ts`, `lib/api/chesscom.ts`, `lib/chess/dossier/index.ts`, `lib/chess/dossier/report.ts`
- **Data ingestion**:
  - Fetches public game history via official **Lichess** and **Chess.com** Public APIs (with automatic rate-limit retries), parsing moves, Elo ratings, results, termination reasons, and per-move clock timestamps (`%clk`).
- **Performance scoring (0–100)**:
  - Evaluates **Openings** (score by variation, book depth), **Middlegame & Tactics** (engine accuracy, `Mistake`/`Blunder` rates), **Endgames** (score delta in games reaching endgames vs. overall average), and **Time Management** (move pace, time-trouble blunders, timeout rate).
- **Psychology / Resilience Radar (6 axes, 0–100, +4 softening)**:
  1. **Stability**: $100 - \text{sessionSwing} \times 2.5$ — score consistency across playing sessions.
  2. **Tilt**: $100 - \text{tiltScore}$ — resistance to cascading losses.
  3. **Recovery**: $50 + \text{gap} \times 2.5$ — win rate in the game immediately following a loss vs. baseline.
  4. **Timeouts**: $100 - \text{flag\%} \times 2$ — percentage of losses by timeout.
  5. **Loss streak**: $100 - \max(0, \text{maxLossStreak} - 2) \times 10$ — longest consecutive loss streak.
  6. **Resigns**: $100 - |\text{resign\%} - 60| \times 1.5$ — resignation rate relative to a balanced 60% baseline.
- **Live Engine in Opponent Repertoire Explorer**: Displays live Stockfish evaluation, best-move arrow, and move classification icons directly inside the opponent's move frequency table.

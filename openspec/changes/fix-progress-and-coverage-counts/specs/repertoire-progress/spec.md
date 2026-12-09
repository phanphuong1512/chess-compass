## ADDED Requirements

### Requirement: Progress counts only drilled positions
Totals and progress of positions to learn SHALL count only positions reached by the repertoire side's own moves. Cards of opponent moves SHALL NOT count, because they are never drilled.

#### Scenario: Sidebar total
- **WHEN** a White repertoire has 365 positions after White's moves and 369 after Black's
- **THEN** the sidebar shows progress out of 365

#### Scenario: Line learned
- **WHEN** every White move of a line has been reviewed and Black's moves have not
- **THEN** the Explorer shows the line as learned (clean, shaky or weak), not unlearned

### Requirement: Coverage is measured, never assumed
Coverage SHALL be the share of games, weighted by real reply frequencies, that the repertoire answers, computed only over positions with game data. It SHALL show "—" when no game data exists. When some games lack data, it SHALL show the measured share, for example "(measured on 72% of games)". A bar SHALL have no minimum width.

#### Scenario: No data
- **WHEN** no position of the repertoire has game data
- **THEN** coverage shows "—" and no "all gaps covered" message is shown

### Requirement: Charts use the quantity they label
A win/draw/loss bar SHALL use the share of wins, draws and losses. Relative bars SHALL scale against the largest value shown. No time estimate is shown without measured durations.

#### Scenario: Win bar
- **WHEN** an opening has 5 wins, 2 draws and 3 losses in 10 games
- **THEN** the win part of its bar is 50% wide

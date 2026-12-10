## ADDED Requirements

### Requirement: Builder displays toggleable popular and highest-win-rate arrows with percentage badges
The repertoire builder SHALL provide toggles for most popular, highest win-rate, repertoire, and engine arrows, and SHALL render each recommendation arrow's win/score percentage directly on the board.

#### Scenario: Distinct popular and highest-win-rate moves
- **WHEN** a position has multiple candidate moves with sufficient games and the most popular move differs from the highest win-rate move
- **THEN** the board renders both arrows with distinct colours and displays their percentage badges along the arrows

#### Scenario: Popular move is also highest win-rate
- **WHEN** the most popular candidate move also has the highest win rate
- **THEN** the board renders a single combined arrow so arrows do not overlap

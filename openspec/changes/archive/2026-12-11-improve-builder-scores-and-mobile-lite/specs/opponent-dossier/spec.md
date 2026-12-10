## ADDED Requirements

### Requirement: Scores display explicit points or scale units
Result bars and player card scores SHALL display concrete points (`points/games`) or explicit `/100` scale units alongside percentages so players can distinguish score, win rate, and 0–100 ratings at a glance.

#### Scenario: Viewing result bar
- **WHEN** a result bar renders wins, draws, and losses
- **THEN** it shows concrete chess points out of total games alongside the score percentage

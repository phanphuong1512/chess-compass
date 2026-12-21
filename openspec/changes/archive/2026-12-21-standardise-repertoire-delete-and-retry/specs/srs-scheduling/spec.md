## ADDED Requirements

### Requirement: A fixed miss waits a day
When a learner misses a move in a lesson (rated Again) and plays it correctly when it comes back at
the end of the line, the system SHALL schedule its card for review in one day instead of leaving it
due at once, and SHALL NOT write a second review log for that move.

#### Scenario: Miss, then fix
- **WHEN** a learner plays a wrong move, then the right one in the end-of-line retry
- **THEN** the move is not due again today, is due tomorrow, and its one review log is the Again

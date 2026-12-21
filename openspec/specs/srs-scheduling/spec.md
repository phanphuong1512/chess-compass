# srs-scheduling Specification

## Purpose
Schedule spaced-repetition review of repertoire positions so users drill each prepared move just before they would forget it. Implemented in `lib/fsrs/scheduler.ts`; settings UI in `components/study/SrsSettingsModal.tsx`.

## Requirements

### Requirement: Two scheduling modes
The system SHALL support a fixed step-ladder mode (default steps 1, 3, 7, 14, 30 days) and an adaptive FSRS-6 mode, selected per repertoire or globally in SRS settings.

#### Scenario: Default settings
- **WHEN** no SRS settings are saved
- **THEN** the step-ladder mode is used with steps 1, 3, 7, 14, 30 days, desired retention 0.9, maximum interval 365 days and a daily new-card limit of 25

#### Scenario: Per-repertoire override
- **WHEN** a repertoire has its own saved settings and global settings also exist
- **THEN** the repertoire's settings are used

### Requirement: Ratings move a card along the step ladder
In step-ladder mode the system SHALL schedule by rating: Again (1) is due again immediately and counts a lapse, Hard (2) repeats the current step, Good (3) advances one step and Easy (4) advances two steps, capped at the last step.

#### Scenario: Good on a new card
- **WHEN** a new card is rated Good
- **THEN** it is scheduled at the first step (1 day) and its state becomes review

#### Scenario: Again on a reviewed card
- **WHEN** a card with prior reviews is rated Again
- **THEN** it is scheduled 0 days out, its state becomes relearning and its lapse count increases by one

### Requirement: FSRS-6 mode uses stability and difficulty
In FSRS mode the system SHALL compute the next interval from card stability, difficulty and retrievability, bounded by desired retention and the maximum interval.

#### Scenario: Interval respects the maximum
- **WHEN** computed stability would produce an interval above the maximum interval
- **THEN** the scheduled interval equals the maximum interval

### Requirement: Every review is logged
The system SHALL produce a review log entry (card id, rating, previous state, stability, difficulty, timestamp) for every scheduled review.

#### Scenario: Review produces a log
- **WHEN** any card is rated
- **THEN** the result contains both the updated card and a review log for that rating

### Requirement: Due-card selection
The system SHALL treat learning and relearning cards as always due, SHALL NOT treat never-reviewed new cards as review-due, and SHALL treat other cards as due when their due date has passed.

#### Scenario: New card is not review-due
- **WHEN** a card has zero reps and state new
- **THEN** it is returned by the new-card queue and not by the review-due queue

### Requirement: A fixed miss waits a day
When a learner misses a move in a lesson (rated Again) and plays it correctly when it comes back at
the end of the line, the system SHALL schedule its card for review in one day instead of leaving it
due at once, and SHALL NOT write a second review log for that move.

#### Scenario: Miss, then fix
- **WHEN** a learner plays a wrong move, then the right one in the end-of-line retry
- **THEN** the move is not due again today, is due tomorrow, and its one review log is the Again

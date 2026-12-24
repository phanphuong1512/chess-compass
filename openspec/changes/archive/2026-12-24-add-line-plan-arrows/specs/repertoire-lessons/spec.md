## ADDED Requirements

### Requirement: A finished line shows the plans from its last position
When a line is finished in a lesson or review, the board SHALL keep its last position and draw arrows for both
sides' next moves (from the engine) and for structural ideas, and circles on key squares and weak enemy pawns.
A panel SHALL explain each colour and give both sides' plan in words.

#### Scenario: Najdorf line learned as White
- **WHEN** the learner finishes a Najdorf line with ...e5
- **THEN** d5 is circled as a key square, d6 as a weak pawn, and the arrows show the next moves of both sides

#### Scenario: Engine unavailable
- **WHEN** no engine evaluation can be had
- **THEN** only the structural ideas, key squares and weak pawns are drawn, and no move is shown as an engine move

### Requirement: The plan stays until it can be read
The last line SHALL wait for Finish before the summary opens, and auto-next SHALL pause long enough to read the plan.

#### Scenario: Last line of the lesson
- **WHEN** the learner finishes the last line
- **THEN** the plan stays on the board until Finish is pressed, then the summary opens

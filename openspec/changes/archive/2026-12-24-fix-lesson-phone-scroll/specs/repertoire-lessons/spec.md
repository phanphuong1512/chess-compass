## ADDED Requirements

### Requirement: A lesson fits the phone screen
On a phone the lesson SHALL keep the board in place after every move: the coach chat SHALL scroll inside its own
box to the newest message, never the page, and Hint and Next SHALL stay visible and uncovered under it.

#### Scenario: Long line on a phone
- **WHEN** the learner plays the 8th move of a line on a 390 px wide screen
- **THEN** the board has not moved, the newest coach message is visible, and Next can be tapped without scrolling

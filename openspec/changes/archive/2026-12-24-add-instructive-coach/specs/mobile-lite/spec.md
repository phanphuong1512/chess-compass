## ADDED Requirements

### Requirement: Phones analyse only the end of a lesson line by themselves
On a phone the lesson SHALL be allowed to run the local engine for the last position of the current line, at a lower depth than on desktop, when no online engine answers.

#### Scenario: No online evaluation on a phone
- **WHEN** a line is studied on a phone and no online engine knows its last position
- **THEN** the local engine analyses that one position so the plan can show both sides' next moves

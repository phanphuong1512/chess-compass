## ADDED Requirements

### Requirement: Feedback prompt after a finished session
The system SHALL, after a signed-in user finishes a lesson session, show a small non-blocking card
asking for feedback that opens the feedback dialog. It SHALL NOT show before the second finished
session, more than once in 7 days, after three dismissals, or within 60 days of sent feedback.

#### Scenario: Second finished session
- **WHEN** a user finishes their second lesson session
- **THEN** the feedback card appears, and its button opens the feedback dialog

#### Scenario: Asked this week
- **WHEN** the card was shown 2 days ago and the user finishes another session
- **THEN** the card does not appear

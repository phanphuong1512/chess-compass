## ADDED Requirements

### Requirement: Streak card after the day's first review
The workspace SHALL show a streak card in the bottom-right corner once a day after the first review of the day, with the current streak, the last seven days (today last, reviewed days ticked) and the best streak, counted by the leaderboard's UTC-day rule. In the evening, when a streak would be lost without a review today, it SHALL show once a reminder to keep it. The card SHALL hide itself after a few seconds or when closed.

#### Scenario: First review of the day
- **WHEN** a user with reviews on the three previous days finishes a review today
- **THEN** the card reads "Streak of 4 days" with the last four days ticked, and it does not appear again that day

## ADDED Requirements

### Requirement: Gift for the first feedback
The system SHALL add 30 days of Premium when an account sends its first feedback since this gift exists, once per account
even if the account is deleted and made again. The feedback dialog SHALL announce the gift only while it can still be earned.
Lifetime Premium earns nothing. A gift that fails SHALL NOT lose the message.

#### Scenario: First message
- **WHEN** a free user sends their first feedback
- **THEN** the message is stored, Premium is on for 30 days and the dialog says so

#### Scenario: Second message
- **WHEN** the same user sends another
- **THEN** the message is stored and no days are added

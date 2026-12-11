## ADDED Requirements

### Requirement: Mistake review covers several of the user's accounts
Mistake review SHALL accept up to 5 accounts, review the mistakes of their pooled games, remember the list on the device, and report an account that cannot be loaded without dropping the others.

#### Scenario: Two accounts reviewed together
- **WHEN** the user adds two Chess.com accounts and loads games
- **THEN** the sample counts the games of both and the mistakes come from both

#### Scenario: Returning user
- **WHEN** the user opens Mistake review again on the same device
- **THEN** the accounts used last time are already listed

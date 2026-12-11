## MODIFIED Requirements

### Requirement: Mistake review covers several of the user's accounts
Mistake review SHALL accept up to 10 accounts, review the mistakes of their pooled games, remember the list on the device, and report an account that cannot be loaded without dropping the others. It SHALL use the same filters as Scout (time controls, period, latest-games limit, rated only), remembered on the device, and once games are loaded it SHALL let the user edit the accounts and reload without returning to the form.

#### Scenario: Two accounts reviewed together
- **WHEN** the user adds two Chess.com accounts and loads games
- **THEN** the sample counts the games of both and the mistakes come from both

#### Scenario: Returning user
- **WHEN** the user opens Mistake review again on the same device
- **THEN** the accounts used last time are already listed

#### Scenario: Filter by time control
- **WHEN** the user keeps only Blitz and loads games
- **THEN** only blitz games are reviewed

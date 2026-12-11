## ADDED Requirements

### Requirement: My Elo comes from the linked accounts
The builder's "My Elo" SHALL be taken from the accounts linked in Settings, preferring Lichess over Chess.com and the time control with the most games, and SHALL show where it came from. A number typed by the user SHALL replace it until the user chooses to use the account rating again.

#### Scenario: Lichess account linked
- **WHEN** a user with a linked Lichess account rated 1,921 in blitz opens the builder
- **THEN** the picker reads "My Elo (1,921)" with "From Lichess · name · Blitz"

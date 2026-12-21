## MODIFIED Requirements

### Requirement: My Elo comes from the linked accounts
The builder's "My Elo" SHALL be taken from the accounts linked in Settings, by default preferring
Lichess over Chess.com and the time control with the most games, and SHALL show where it came from.
The picker SHALL list every linked account's Rapid and Blitz ratings; the one the user picks SHALL be
used and remembered. A number typed by the user SHALL replace it until the user picks an account rating again.

#### Scenario: Lichess account linked
- **WHEN** a user with a linked Lichess account rated 1,921 in blitz opens the builder
- **THEN** the picker reads "My Elo (1,921)" with "From Lichess · name · Blitz"

#### Scenario: Pick another account
- **WHEN** the user picks their Chess.com Rapid rating in the picker
- **THEN** that rating is used, shown as "Chess.com · name · Rapid", and kept on the next visit

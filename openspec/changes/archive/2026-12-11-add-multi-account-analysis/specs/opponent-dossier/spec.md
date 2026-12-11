## ADDED Requirements

### Requirement: A player can be scouted across several accounts
Scouting SHALL accept up to 5 accounts (Chess.com or Lichess, in any mix) for one player, download them in parallel, and build one report from their pooled games, counting a game that appears in two accounts once. An account that cannot be loaded SHALL be named in a message and left out; the report SHALL fail only when no account loads.

#### Scenario: Chess.com and Lichess accounts together
- **WHEN** the user scouts `alice` on Chess.com and `alice` on Lichess
- **THEN** the report covers the games of both accounts and shows both platform marks

#### Scenario: One account does not exist
- **WHEN** one of three accounts is not found
- **THEN** the report is built from the other two and a message names the missing account

#### Scenario: Refresh a pooled report
- **WHEN** the user refreshes a report built from several accounts
- **THEN** every account is downloaded again with the same filters

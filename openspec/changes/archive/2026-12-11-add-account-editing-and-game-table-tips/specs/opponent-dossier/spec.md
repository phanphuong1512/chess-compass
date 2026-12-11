## MODIFIED Requirements

### Requirement: A player can be scouted across several accounts
Scouting SHALL accept up to 10 accounts (Chess.com or Lichess, in any mix) for one player, download them in parallel, and build one report from their pooled games, counting a game that appears in two accounts once. An account that cannot be loaded SHALL be named in a message and left out; the report SHALL fail only when no account loads.

#### Scenario: Chess.com and Lichess accounts together
- **WHEN** the user scouts `alice` on Chess.com and `alice` on Lichess
- **THEN** the report covers the games of both accounts and shows both platform marks

#### Scenario: One account does not exist
- **WHEN** one of three accounts is not found
- **THEN** the report is built from the other two and a message names the missing account

#### Scenario: Refresh a pooled report
- **WHEN** the user refreshes a report built from several accounts
- **THEN** every account is downloaded again with the same filters

## ADDED Requirements

### Requirement: The accounts of a report can be edited in place
A Scout report SHALL offer an Accounts control listing the accounts it was built from. In it the user SHALL be able to remove accounts and add accounts (an account confirmed not to exist is refused), and then analyse again once with the same filters, without returning to the search form.

#### Scenario: Add an account to a report
- **WHEN** a report covers `alice` and the user adds `bobby` in Accounts and chooses Analyse again
- **THEN** the report is rebuilt from the games of both accounts

#### Scenario: A name that does not exist
- **WHEN** the user adds a Lichess name that Lichess reports as missing
- **THEN** it is not added and a message says no such account exists

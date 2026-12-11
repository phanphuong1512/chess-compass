## ADDED Requirements

### Requirement: A report can use some of its accounts
The Accounts control SHALL let the user tick which listed accounts and files to use, or tick all of them at once. Analyse again SHALL use only the ticked ones, and unticked accounts SHALL stay listed when the control is reopened in the same browser tab.

#### Scenario: Use only some accounts
- **WHEN** a report covers `alice` and `bobby` and the user unticks `alice` and chooses Analyse again
- **THEN** the report is rebuilt from `bobby` alone, and reopening Accounts still lists `alice`, unticked

#### Scenario: Select all
- **WHEN** some listed accounts are unticked and the user ticks All accounts
- **THEN** every listed account and file is ticked

## ADDED Requirements

### Requirement: Every course chapter is open
Every chapter of every library course SHALL be available on every plan, and adding a course SHALL copy
all its chapters. The free plan's repertoire line cap SHALL still apply when the moves are saved.

#### Scenario: Free account adds the Caro-Kann
- **WHEN** an account with free-plan limits adds a course whose fourth chapter is the Exchange Variation
- **THEN** its repertoire gets every chapter, the Exchange Variation included

## REMOVED Requirements

### Requirement: Free chapters of a course
**Reason**: The owner made every chapter free; the 500-line cap already limits free accounts.
**Migration**: None. Free accounts that copied a course before can press "Add the missing lines" to get the other chapters.

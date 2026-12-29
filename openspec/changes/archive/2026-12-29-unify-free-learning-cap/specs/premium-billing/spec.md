## ADDED Requirements

### Requirement: Free-plan learning cap
On the free plan (once payments are open) the user SHALL learn at most 200 lines across all
repertoires; Premium SHALL have no cap. A line counts as learned once every move of the user's side
on it is no longer new. Every Learn session SHALL check the cap when it starts. Importing, browsing,
editing, Review and Practice SHALL never be capped.

#### Scenario: Learning past the cap
- **WHEN** a free user who has learned 200 lines presses Learn on a chapter with new lines
- **THEN** the upgrade dialog opens and no session starts

#### Scenario: Last lines of the allowance
- **WHEN** a free user who has learned 197 lines starts Learn on a chapter with 10 new lines
- **THEN** the session offers the first 3 of them

#### Scenario: Count in the sidebar
- **WHEN** a free user has learned 57 lines
- **THEN** the sidebar and Settings → Billing show 57 / 200 lines learned

#### Scenario: Reviewing past the cap
- **WHEN** a free user who has learned 230 lines (for example before the cap applied) has due cards
- **THEN** Review starts as usual

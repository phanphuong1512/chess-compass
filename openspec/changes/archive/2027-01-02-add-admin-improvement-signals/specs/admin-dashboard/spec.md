## ADDED Requirements
### Requirement: What to improve
`/admin?tab=improve` SHALL list problems found in the data, ordered by the number of people or sessions affected, each with the figures it rests on and one suggested next step. A
problem SHALL be listed only above its minimum sample. The page SHALL also show every call to action with times seen, clicked, click rate and its change against the 14 days before, and every page with visits, quick exits and errors.

#### Scenario: Unpaid orders
- **WHEN** 10 people opened a checkout in the last 30 days and 3 paid
- **THEN** the list says that 7 of 10 left without paying and suggests what to check

#### Scenario: Nothing counted yet
- **WHEN** no usage has been counted
- **THEN** the page says that counting has just started and still lists the problems found in older data

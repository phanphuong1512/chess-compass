## MODIFIED Requirements

### Requirement: Every course chapter is open
Every chapter of every library course SHALL be available on every plan, and adding a course SHALL copy
all its chapters and lines, whatever the plan. The free plan SHALL NOT cap what is saved; its cap is
on learning (premium-billing, "Free-plan learning cap").

#### Scenario: Free account adds the Caro-Kann
- **WHEN** an account with free-plan limits adds a course whose fourth chapter is the Exchange Variation
- **THEN** its repertoire gets every chapter and every line, the Exchange Variation included

#### Scenario: Free account at the cap adds a course
- **WHEN** an account that has already learned 200 lines adds a course
- **THEN** every chapter of the course is saved and listed, and its lines can be browsed

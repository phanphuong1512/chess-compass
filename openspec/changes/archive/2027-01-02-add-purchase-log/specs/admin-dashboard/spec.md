## ADDED Requirements

### Requirement: Purchase log
The Revenue page SHALL list every paid order, newest first, with the buyer's name and email, the plan, the amount paid,
the order code and the time payment was completed (UTC+7). An order whose account was deleted SHALL stay in the list.

#### Scenario: Someone pays
- **WHEN** an order is marked paid and the owner opens Revenue
- **THEN** the order is at the top with who paid and when

#### Scenario: Buyer deleted their account
- **WHEN** the buyer of a paid order no longer has an account
- **THEN** the order is listed as a deleted account with its amount and time

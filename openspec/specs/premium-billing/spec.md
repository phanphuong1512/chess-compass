# premium-billing Specification

## Purpose

How plans and Premium status are shown to the user on the pricing page and around the app.

## Requirements

### Requirement: Current plan is marked on the pricing page
The pricing page SHALL mark the plan the signed-in account is on: Free for an account without
Premium, otherwise the Premium plan it last bought, whose buy button reads "Extend".

#### Scenario: After buying one month
- **WHEN** a payment for the 1-month plan is confirmed
- **THEN** the 1-month row is marked as the current plan without a page reload

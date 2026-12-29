# promo-codes Specification

## Purpose

Discount codes made by an admin and used at checkout.

## Requirements

### Requirement: Admin discount codes
The admin SHALL be able to create discount codes with a percent off from 1 to 95, an optional limit on paid uses and an optional last day, switch them off and on, and see how many paid orders used each. The admin endpoints SHALL answer 404 to everyone else.

#### Scenario: Create a code
- **WHEN** the admin creates "GIAM30" at 30% with 10 uses
- **THEN** it is listed as active with 0 / 10 paid uses

### Requirement: Discount code at checkout priced on the server
Checkout SHALL accept a discount code. The server SHALL price the order from the plan and the code's percent, rounded to 1,000 VND and never below 2,000 VND, and SHALL ignore any amount sent by the client. A code SHALL be refused when it is unknown, switched off, past its last day, out of uses, or already used by this user on a paid order. Applying a different code to an open order SHALL expire that order and create a new one.

#### Scenario: Valid code
- **WHEN** a user applies "GIAM30" to an 18,000 VND plan
- **THEN** the dialog shows 18,000 struck through and a new QR for 13,000 VND

#### Scenario: Code used up
- **WHEN** a code with 1 use has one paid order and another user applies it
- **THEN** checkout says the code has been used up and the price does not change

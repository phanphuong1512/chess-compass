## ADDED Requirements

### Requirement: Discount offer on a return visit
The system SHALL show a free account, on a later browser session than its first, a dialog with every
plan's previous and current launch price and a link to the pricing page. It SHALL NOT show on the
first visit, on the pricing page, when checkout is closed or no launch slots are left, and SHALL NOT
show again within 3 days on the same browser.

#### Scenario: Free user comes back
- **WHEN** a free account opens the app in a new browser session and the offer was not shown in the last 3 days
- **THEN** the offer dialog lists 1 month at 9.000đ with 29.000đ struck through

#### Scenario: First visit
- **WHEN** a browser opens the app for the first time
- **THEN** no offer dialog is shown

#### Scenario: Paying user
- **WHEN** a Premium account opens the app
- **THEN** no offer dialog is shown and the price list is not fetched for it

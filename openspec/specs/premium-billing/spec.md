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

### Requirement: Premium plans priced on the server
The system SHALL offer Premium for 30 days at 9.000đ, 90 days at 24.000đ, 180 days at 39.000đ,
365 days at 69.000đ and for life at 179.000đ while launch slots are left, from one server-side table that the pricing page reads. An
order SHALL be priced from that table only; any amount sent by the client SHALL be ignored.

#### Scenario: Client sends its own amount
- **WHEN** a signed-in user creates an order with plan `premium_1m` and amount 1
- **THEN** the order's amount is 9.000đ

#### Scenario: Same plan twice
- **WHEN** a user presses Pay twice for the same plan while the first order is still open
- **THEN** both presses return the same order code

### Requirement: Launch price for the first 100 buyers
Those prices SHALL be launch prices, about 70% off the full prices 29.000đ, 79.000đ, 129.000đ, 229.000đ and
599.000đ. They SHALL be charged while fewer than 100 distinct users have a paid order and to anyone who has already
paid; other orders SHALL be charged the full price. During the launch the pricing page and the offer dialog SHALL show
the same 70% cut, the full price struck through and the launch spots left.

#### Scenario: Launch spots used up
- **WHEN** 100 distinct users have a paid order and a user who never paid creates a `premium_1m` order
- **THEN** the order's amount is 29.000đ

#### Scenario: Launch still on
- **WHEN** 99 distinct users have a paid order and a user who never paid opens the pricing page
- **THEN** 1 month costs 9.000đ with 29.000đ struck through and 1/100 spots left

### Requirement: Bank transfer confirmed by SePay
The system SHALL accept SePay webhooks only with the configured API key, compared in constant
time, and SHALL answer 503 when payments are not configured. It SHALL ignore, without storing
anything, outgoing transfers, transfers to another account and transfers without this project's
order code.

#### Scenario: Another project's transfer
- **WHEN** a webhook arrives whose content is `ITV12P34567`
- **THEN** it is answered 200 and nothing is stored

### Requirement: Premium granted exactly once
A full payment SHALL mark its order paid and extend Premium by the plan's days on top of any time
left; a lifetime plan SHALL never expire. A transaction id SHALL be applied at most once, an order
SHALL be paid at most once, and a payment below the price SHALL mark the order underpaid without
granting Premium. A full payment after the order expired SHALL still be honoured.

#### Scenario: Renewing with time left
- **WHEN** a user with 10 days of Premium pays for 30 days
- **THEN** they have 40 days of Premium

#### Scenario: Webhook sent twice
- **WHEN** SePay sends the same transaction again
- **THEN** Premium is not extended a second time

### Requirement: Free-plan limits
Free users SHALL be limited to learning 200 lines (see "Free-plan learning cap"), 5 scouted players
and 10 Stockfish game reviews per calendar month (UTC), and 2 linked game accounts; Premium users
SHALL have no line, scout or review limit and up to 10 linked accounts. Past the scout, review or
linked-account limit the API SHALL answer 402 with code `PREMIUM_REQUIRED`; past any limit the UI
SHALL offer the plans. Importing, editing or reviewing lines SHALL never be blocked.

#### Scenario: Sixth player in a month
- **WHEN** a free user scouts a sixth different player in one month
- **THEN** the scout does not run and the upgrade dialog opens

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

### Requirement: Scoresheet scan limit
Free users SHALL have 5 successful scoresheet photo scans per calendar month (UTC); Premium users SHALL have no monthly limit. Every user SHALL be limited to 40 scans a day. Typed
moves SHALL never be counted.

#### Scenario: Sixth scan
- **WHEN** a free user scans a sixth sheet in one month
- **THEN** the API answers 402 with code `PREMIUM_REQUIRED` and the upgrade dialog opens

#### Scenario: Failed read
- **WHEN** the photo cannot be read
- **THEN** the scan is not counted

### Requirement: Checkout can be paid on the same phone
While a payment code is open, the checkout SHALL list what Premium includes. On a phone-width screen it SHALL also offer to save the QR code as a picture, through the share sheet where the browser has one and as a download otherwise, and say how to use it.

#### Scenario: Paying on the phone that shows the code
- **WHEN** a user on a phone taps "Save the QR code"
- **THEN** the picture of that order's code is offered for saving and the checkout stays open

#### Scenario: Computer
- **WHEN** the checkout is open at desktop width
- **THEN** the save button is not shown

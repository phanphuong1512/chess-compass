# referral-rewards Specification

## Purpose

How users invite friends, what the friend and the inviter get, and how Premium users are told that their time is running out.

## Requirements

### Requirement: Personal invite link
The system SHALL give every signed-in user one lasting invite code and a link that carries it, shown with the number of
friends who paid. The code of an opened link SHALL be kept on that browser through sign-in and applied at checkout. The
system SHALL NOT reveal the referrer's account id to the friend.

#### Scenario: Friend opens the link and buys
- **WHEN** a visitor opens an invite link, signs in and opens checkout
- **THEN** the order already carries the code and its lower price

### Requirement: Friend discount on the first purchase
An invite code SHALL take 10% off the current price of a user's first purchase, rounded like discount codes. It SHALL be
refused for the user's own code and for an account that has already paid, and a refused link code SHALL leave checkout at the
normal price.

#### Scenario: 12-month plan
- **WHEN** an invited user who never paid orders the 69,000 VND plan
- **THEN** the order is 62,000 VND

#### Scenario: Own code
- **WHEN** a user enters their own invite code
- **THEN** checkout says it is their own code and the price does not change

### Requirement: Referrer reward
The system SHALL add 30 days of Premium to the referrer when a friend's first payment with their code arrives in full, on top
of time left, at most once per friend.

#### Scenario: Webhook sent twice
- **WHEN** the payment webhook for a referred order arrives twice
- **THEN** the referrer gets 30 days once

### Requirement: Renewal notice
The system SHALL tell a Premium user that Premium ends when 7 days or fewer are left, with a way to extend. Once closed it
SHALL NOT show again on that browser for the same end date. It SHALL NOT show for lifetime Premium.

#### Scenario: Three days left
- **WHEN** a user whose Premium ends in 3 days opens the app
- **THEN** a notice says so and links to the pricing page

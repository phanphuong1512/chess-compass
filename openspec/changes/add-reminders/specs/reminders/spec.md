## ADDED Requirements

### Requirement: Unfinished checkout notice
The app SHALL offer a signed-in user without Premium to continue a checkout they opened on this device between 10 minutes and
7 days ago and did not pay, until they answer the notice once.

#### Scenario: Continue
- **WHEN** the user presses "Continue payment"
- **THEN** the pricing page opens the checkout of the same plan with a new or still open QR code

### Requirement: Reminder emails
Once a day the system SHALL email users whose latest order is 3 hours to 7 days old and unpaid and who have no Premium (at
most once in 30 days), and users with at least 5 due reviews who were last seen 2 to 30 days ago (at most once in 7 days, and
no more than 3 since their last visit). A user SHALL get at most one email per run. Only users who turned reminder emails on
SHALL get any; they are off by default, and the time they were turned on is stored.

#### Scenario: Never asked
- **WHEN** a user has due reviews but never turned reminders on
- **THEN** no email is sent

#### Scenario: Both reasons apply
- **WHEN** a user has an unpaid order and due reviews
- **THEN** only the checkout reminder is sent

#### Scenario: Not configured
- **WHEN** the email key or sender is missing
- **THEN** no user is selected and nothing is sent

### Requirement: Invitation to turn reminders on
After a finished study session the app SHALL ask a signed-in user who has reminders off, once per device, whether to turn
them on, and say what will be sent.

#### Scenario: Turned on
- **WHEN** the user presses "Turn on"
- **THEN** reminders are on and the notice says where to turn them off

### Requirement: Opting out
Every reminder SHALL carry an unsubscribe link that works without signing in, only for its own user, and only after a
confirmation; Settings SHALL let a signed-in user turn reminders off and on.

#### Scenario: Mail scanner opens the link
- **WHEN** the link is only opened
- **THEN** the user stays subscribed until the button is pressed

#### Scenario: Altered link
- **WHEN** the user id or the signature in the link was changed
- **THEN** nobody is unsubscribed

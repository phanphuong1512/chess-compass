## ADDED Requirements

### Requirement: Presence heartbeat
While a signed-in user has the app open in a visible tab, the client SHALL post `/api/presence` about
once a minute. The server SHALL store the time as the user's last seen time and add the gap since the
previous heartbeat (up to 2.5 minutes) to that user's open time for the local day (UTC+7). No page
address or content SHALL be stored, and deleting the account SHALL delete these rows.

#### Scenario: Hidden tab
- **WHEN** the user switches to another browser tab
- **THEN** no heartbeat is sent until the app's tab is visible again

### Requirement: Admin customer view
`/admin` SHALL show, from D1 at request time, how many users had a heartbeat in the last 3 minutes and
who they are, visitors today and in 7 days, regular users (app open on 4 or more of the last 14 days),
users by plan (Premium, Lifetime, Expired, Free), paying users, revenue in total and in 30 days,
estimated MRR and the share of users who ever paid.

#### Scenario: A user opens the app
- **WHEN** a signed-in user opens the app and the owner reloads the overview
- **THEN** the online count and visitors today each include that user

#### Scenario: Presence not migrated
- **WHEN** migration 0006 is not applied
- **THEN** the dashboard still loads and says which migration is missing

### Requirement: Admin pages
The dashboard SHALL be split into Overview, Customers, Revenue, Engagement and Feedback pages reached
from a sidebar (`/admin?tab=<id>`), and the overview SHALL refresh itself every minute while visible.

#### Scenario: Owner opens Customers
- **WHEN** the owner selects Customers
- **THEN** every account is listed with its plan, amount paid, last seen, days open in 14 days and minutes in 30 days

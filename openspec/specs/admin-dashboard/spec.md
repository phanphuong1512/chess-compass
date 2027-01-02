# admin-dashboard Specification

## Purpose

Private, owner-only product telemetry dashboard at `/admin` reporting signups, active usage, retention cohorts, activation funnel, and study volume directly from Cloudflare D1.

## Requirements

### Requirement: Admin dashboard is restricted to the owner account
The system SHALL serve `/admin` only to a signed-in user whose Google email is on the admin allowlist (`phuongandphan@gmail.com`, compared case-insensitively), and SHALL respond with the standard not-found page to everyone else.

#### Scenario: Owner opens the dashboard
- **WHEN** the user signed in as `phuongandphan@gmail.com` opens `/admin`
- **THEN** the dashboard with product metrics is shown

#### Scenario: Another signed-in user opens the route
- **WHEN** a user signed in with any other Google account opens `/admin`
- **THEN** the not-found page is shown and no metrics are rendered

#### Scenario: Signed-out visitor opens the route
- **WHEN** a visitor without a session opens `/admin`
- **THEN** the not-found page is shown

### Requirement: Admin dashboard is not discoverable
The system SHALL NOT link to `/admin` from any button, menu or page, SHALL mark it `noindex`, and SHALL NOT cache its response.

#### Scenario: Navigating the app
- **WHEN** a user browses every view of the study app
- **THEN** no control leads to `/admin`

### Requirement: Admin dashboard reports product health from real data
The system SHALL compute every figure from D1 at request time, excluding `__legacy__` rows, and SHALL show at least: total users, new users in the last 7 days against the 7 days before, active users over 1, 7 and 30 days, an activation funnel, signups, active users and reviews per day for the last 30 days, weekly retention cohorts, and per-user activity.

#### Scenario: New signup appears
- **WHEN** a new Google account signs in for the first time and the owner reloads `/admin`
- **THEN** total users, new users this week and today's signup column each increase by one

#### Scenario: Empty product
- **WHEN** there are no users yet
- **THEN** every chart shows an empty state sentence instead of fabricated numbers

### Requirement: Admin dashboard lists and classifies every user
The system SHALL show every user account on `/admin` with a status derived from activity
(New: joined within 7 days; Active: active within 7 days; At risk: last active 7–30 days ago;
Dormant: no activity for 30+ days), its study totals, and controls to search by name or email,
filter by status or missing repertoire, and sort by any numeric or date column.

#### Scenario: Owner filters dormant users
- **WHEN** the owner selects the Dormant filter
- **THEN** only accounts with no activity in the last 30 days are listed, with the count shown

### Requirement: Admin dashboard shows when reviews happen
The system SHALL show reviews from the last 30 days as a weekday by hour grid in UTC+7 and
name the busiest slot, or an empty-state sentence when there are none.

#### Scenario: No reviews
- **WHEN** no reviews were logged in the last 30 days
- **THEN** the grid is replaced by an empty-state sentence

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

### Requirement: Admin dashboard shows user feedback
The system SHALL list every feedback message on `/admin`, newest first, with the sender's name and
email, category, page, time and whether it is resolved; SHALL let the owner filter by
Open / Resolved / All and by category; and SHALL let only the owner mark a message resolved or
reopen it. Any other caller of the admin feedback endpoint SHALL get a not-found response.

#### Scenario: Owner reads new feedback
- **WHEN** a user sends feedback and the owner reloads `/admin`
- **THEN** the message appears at the top of the Feedback section under Open

#### Scenario: Owner resolves a message
- **WHEN** the owner presses Resolve on a message
- **THEN** it moves to Resolved and stays there after a reload

#### Scenario: Non-admin calls the admin endpoint
- **WHEN** a signed-in user who is not the owner sends a request to the admin feedback endpoint
- **THEN** the server answers 404 and nothing changes

### Requirement: What to improve
`/admin?tab=improve` SHALL list problems found in the data, ordered by the number of people or sessions affected, each with the figures it rests on and one suggested next step. A
problem SHALL be listed only above its minimum sample. The page SHALL also show every call to action with times seen, clicked, click rate and its change against the 14 days before, and every page with visits, quick exits and errors.

#### Scenario: Unpaid orders
- **WHEN** 10 people opened a checkout in the last 30 days and 3 paid
- **THEN** the list says that 7 of 10 left without paying and suggests what to check

#### Scenario: Nothing counted yet
- **WHEN** no usage has been counted
- **THEN** the page says that counting has just started and still lists the problems found in older data

### Requirement: The funnel shows recent accounts
Beside the figures of all accounts, each step of the activation funnel SHALL show the share of accounts opened 2 to 16 days ago, with their number. "What to improve" SHALL judge the funnel by those accounts only.

#### Scenario: Old accounts dropped off, new ones do not
- **WHEN** most accounts from a month ago never made a repertoire and nearly all recent ones did
- **THEN** that step is not listed as a problem

### Requirement: Purchase log
The Revenue page SHALL list every paid order, newest first, with the buyer's name and email, the plan, the amount paid,
the order code and the time payment was completed (UTC+7). An order whose account was deleted SHALL stay in the list.

#### Scenario: Someone pays
- **WHEN** an order is marked paid and the owner opens Revenue
- **THEN** the order is at the top with who paid and when

#### Scenario: Buyer deleted their account
- **WHEN** the buyer of a paid order no longer has an account
- **THEN** the order is listed as a deleted account with its amount and time

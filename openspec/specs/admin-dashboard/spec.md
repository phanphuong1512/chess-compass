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

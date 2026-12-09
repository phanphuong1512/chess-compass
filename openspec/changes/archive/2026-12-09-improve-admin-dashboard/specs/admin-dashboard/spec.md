## ADDED Requirements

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

## ADDED Requirements
### Requirement: Scoresheet scan limit
Free users SHALL have 5 successful scoresheet photo scans per calendar month (UTC); Premium users SHALL have no monthly limit. Every user SHALL be limited to 40 scans a day. Typed
moves SHALL never be counted.

#### Scenario: Sixth scan
- **WHEN** a free user scans a sixth sheet in one month
- **THEN** the API answers 402 with code `PREMIUM_REQUIRED` and the upgrade dialog opens

#### Scenario: Failed read
- **WHEN** the photo cannot be read
- **THEN** the scan is not counted

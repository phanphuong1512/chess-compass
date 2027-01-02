## Why
After two paid orders were not applied on 2027-01-02, the owner had to compare bank messages with the database. The dashboard showed revenue totals but not who paid and when.

## What Changes
- Revenue page: a log of every paid order, newest first, with buyer, plan, amount, order code and the time payment was completed.

## Impact
`loadCustomerRawData`, `buildCustomerMetrics`, `AdminDashboard`. No schema change; past orders are included.

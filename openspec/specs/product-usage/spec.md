# product-usage Specification

## Purpose

What the app counts about its own use, and what it never stores.

## Requirements

### Requirement: Usage counts without content
The app SHALL count per day, at most once per tab session each: pages opened, pages left within 10 seconds, calls to action seen and clicked, free limits reached and page errors.
Only names from a fixed list SHALL be accepted. No text, address or visitor id SHALL be stored; signed-out use SHALL be kept as a total only. Deleting the account SHALL delete its counts.

#### Scenario: Unknown name
- **WHEN** a request carries an event or subject that is not on the list
- **THEN** that entry is ignored

#### Scenario: Signed-out visitor
- **WHEN** a signed-out visitor sees and clicks a sign-in button
- **THEN** the seen and clicked totals of that button each grow by one and nothing identifies the visitor

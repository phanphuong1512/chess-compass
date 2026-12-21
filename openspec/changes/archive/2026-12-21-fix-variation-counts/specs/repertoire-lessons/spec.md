## ADDED Requirements

### Requirement: Variation counts match what opens
A count of variations SHALL equal the number of rows the user sees when opening that chapter or
variation (its direct sub-variations), so a count of variations never exceeds the count of lines in it.

#### Scenario: Nested branches
- **WHEN** a chapter's 3 lines split into 2 variations and one of them splits again into 2
- **THEN** the chapter card shows 3 lines and 2 variations, and that variation's button shows 2 sub-variations

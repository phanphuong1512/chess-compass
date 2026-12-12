## ADDED Requirements

### Requirement: Arrow labels do not cover each other
When two or more arrows carry a label, each label SHALL show only its value, and labels that would
overlap SHALL be moved apart. When the mouse is near a label, that label SHALL come to the front,
be highlighted and show the full opening name, while the others dim. A single label SHALL show the
full name.

#### Scenario: Hovering one of three arrows
- **WHEN** the board shows arrows labelled 40%, 24% and 20% and the mouse moves onto the 40% label
- **THEN** it reads "Advance Variation · 40%" on top and the other two labels are dimmed

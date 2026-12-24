## ADDED Requirements

### Requirement: Corner notices share one style
Every notice in the bottom-right corner (action results, saving progress, streak, feedback prompt) SHALL use
one shared layout and SHALL stack in one column above the feedback button without overlapping. A notice that
closes by itself SHALL stay open while it is hovered or focused.

#### Scenario: Two notices at once
- **WHEN** an error notice and the feedback prompt are both open
- **THEN** both are fully visible, one above the other, with the same width, radius, icon tile and close button

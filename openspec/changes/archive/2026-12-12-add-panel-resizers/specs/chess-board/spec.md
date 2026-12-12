## ADDED Requirements

### Requirement: Resizable workspace panels
The repertoire board screen SHALL let the user drag the borders of the chapters panel, the side panel and the bottom panel to resize them, each border showing a six-dot grip. Sizes SHALL stay within limits, reset on double-click, and be kept on the device.

#### Scenario: Make the bottom panel taller
- **WHEN** the user drags the grip above the bottom panel up by 100px
- **THEN** the panel grows by 100px, the board shrinks to fit, and the size is the same after a reload

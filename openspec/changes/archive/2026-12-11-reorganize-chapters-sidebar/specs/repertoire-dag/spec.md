## ADDED Requirements

### Requirement: Chapters panel groups lines under static headings and nested branches
The chapters panel beside the board SHALL show each line group ("Main line", "After <move>") as a heading that does not collapse, and under it the group's main branches, split where its lines first diverge. Each branch SHALL open onto its own branches down to single lines, show only the opening name that is new below its parent, and be highlighted only when the board's move path runs through it.

#### Scenario: Opening a branch
- **WHEN** the user clicks "3...Bc5" under "After e5" in an Italian repertoire
- **THEN** it opens onto its own branches such as "4...Nf6 Giuoco Pianissimo", and the "After e5" heading itself stays as it was

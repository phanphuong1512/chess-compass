## ADDED Requirements

### Requirement: Deeper Scout sections need sign-in
The system SHALL show a signed-out visitor the Openings section of a Scout report in full, and SHALL render every later section (plan, rivals, psychology, time, mistakes, gambits, endgames, repertoire) as a blurred, non-interactive preview with a Sign in with Google prompt; those sections' nav entries SHALL carry a lock icon. Signed-in users see every section.

#### Scenario: Guest scouts an opponent
- **WHEN** a visitor without a session scouts a player
- **THEN** the Openings section is readable and the other sections are blurred behind a sign-in prompt

#### Scenario: Signed-in user scouts an opponent
- **WHEN** a signed-in user scouts a player
- **THEN** every section is shown without blur

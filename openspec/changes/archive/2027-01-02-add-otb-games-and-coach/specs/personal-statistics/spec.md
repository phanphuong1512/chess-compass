## ADDED Requirements
### Requirement: Skill profile
Statistics SHALL show a profile of the user's analysed games on six axes (opening, middlegame, endgame, tactics, conversion, stability), accuracy
in each of the three phases, the advantage conversion rate, and up to three strengths and three weaknesses with their number of games or positions and average loss of
winning chances. An axis below its minimum sample SHALL be shown as not enough data.

#### Scenario: Few analysed games
- **WHEN** no game has evaluations
- **THEN** the panel offers to analyse recent games on the device and shows no numbers

#### Scenario: Weakness to practice
- **WHEN** a weakness is listed
- **THEN** it leads to the user's own positions of that kind in Mistake review

## ADDED Requirements

### Requirement: Leaderboard identity
The leaderboard and the account card SHALL show each player under the name they typed, or else their Google name, and with the animal avatar they picked, or else their Google picture (https from googleusercontent.com only), or else their initial. Emails and user ids SHALL NOT leave the server. Names given out at random before this change SHALL give way to the Google name.

#### Scenario: Player who changed nothing
- **WHEN** a player who never typed a name or picked an avatar appears on the leaderboard
- **THEN** their Google name and Google picture are shown

#### Scenario: Old random name
- **WHEN** a player still has a name like QuietKnight000 from the old random names
- **THEN** their Google name is shown instead

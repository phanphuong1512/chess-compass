# mistake-review Specification

## Purpose

Drill the mistakes one chosen Chess.com or Lichess account made in its own games: the account's moves only, judged by lost winning chances, with best moves from the platform's analysis or the engine. Built by `lib/chess/mistakes.ts` and shown by `components/study/MistakeReviewView.tsx`. No built-in sample positions.

## Requirements

### Requirement: Mistake review reviews one chosen account
The system SHALL offer a "Mistake review" screen where the user picks a platform and enters a username, SHALL download that account's games for the chosen period, and SHALL show nothing to drill until an account is loaded. No position SHALL come from built-in sample data.

#### Scenario: No account entered
- **WHEN** the user opens Mistake review without loading an account
- **THEN** the screen asks for the account and shows no positions

#### Scenario: Account remembered
- **WHEN** the user loads an account and later returns to Mistake review
- **THEN** the platform and username are filled in with that account

### Requirement: Only the account's own moves are drilled
The system SHALL drill only moves played by the loaded account, judged as on Lichess (the platform's own judgement when given, else a loss of winning chances of 10 points or more for a mistake and 15 or more for a blunder, with Lichess's rules for forced mates), and SHALL never drill a move played by its opponents.

#### Scenario: Opponent blunders
- **WHEN** the opponent of the loaded account blunders in a game
- **THEN** that move does not appear in the drill

#### Scenario: Board side
- **WHEN** a drill position is shown
- **THEN** the board is oriented for the loaded account's colour in that game and it is that colour to move

### Requirement: Evaluations and best moves
The system SHALL use the platform's evaluations when a game has them, SHALL offer an engine pass for games without evaluations, and SHALL find the best move for the shown position with the engine when the source does not give one.

#### Scenario: Unanalysed games
- **WHEN** some loaded games have no evaluations
- **THEN** the screen says how many and offers to analyse the next ten with the engine

#### Scenario: Solution
- **WHEN** the user asks for the solution
- **THEN** the best move is shown on the board with a short explanation

### Requirement: Mistake review covers several of the user's accounts
Mistake review SHALL accept up to 10 accounts, review the mistakes of their pooled games, remember the list on the device, and report an account that cannot be loaded without dropping the others. It SHALL use the same filters as Scout (time controls, period, latest-games limit, rated only), remembered on the device, and once games are loaded it SHALL let the user edit the accounts and reload without returning to the form.

#### Scenario: Two accounts reviewed together
- **WHEN** the user adds two Chess.com accounts and loads games
- **THEN** the sample counts the games of both and the mistakes come from both

#### Scenario: Returning user
- **WHEN** the user opens Mistake review again on the same device
- **THEN** the accounts used last time are already listed

#### Scenario: Filter by time control
- **WHEN** the user keeps only Blitz and loads games
- **THEN** only blitz games are reviewed

### Requirement: Mistakes return on a schedule
A mistake the user has tried in Mistake review SHALL be scheduled with the user's spaced-repetition settings: solved without help moves it forward, solved after
a wrong try or a hint repeats the step, and showing the solution resets it. Due mistakes SHALL be playable without loading any account, and their number SHALL be shown on the dashboard and in Mistake review.

#### Scenario: Solved at once
- **WHEN** the user solves a mistake on the first try with the default settings
- **THEN** it comes back the next day, then after 3, 7, 14 and 30 days

#### Scenario: Due mistakes
- **WHEN** 4 mistakes are due
- **THEN** Mistake review offers them first, with no account to choose

### Requirement: Mistake themes
Each mistake SHALL carry a theme read from the position (for example a hanging piece, a missed mate or a rook ending), and the list SHALL be filterable by theme.

#### Scenario: Filter by theme
- **WHEN** the user picks the theme "Hanging piece"
- **THEN** only mistakes of that theme are shown

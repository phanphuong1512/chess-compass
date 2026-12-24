# middlegame-training Specification

## Purpose

Middlegame study: tactical motifs learned from a played lesson, five rising exercises and unlimited themed practice.
Pawn structures learned from their plans, a model game and a practice game.

## Requirements

### Requirement: Tactic topics open on a played lesson
Each of the 18 tactic topics SHALL open on a lesson played move by move with the plan drawn on the board, together with
how to spot the tactic and the common mistake. A topic with solved exercises SHALL open on its exercises instead. In
Vietnamese every topic name SHALL be the Vietnamese name followed by the original name in brackets.

#### Scenario: First visit to a topic
- **WHEN** the user opens Pin with nothing solved
- **THEN** the lesson asks for its first move and shows its arrows, and a button leads to the five exercises

### Requirement: Exercises play out the whole idea
Each topic SHALL have five exercises from real games whose ratings rise from first to last. The learner SHALL play at
least two moves in each before it counts as solved, with the opponent's replies in between. Before the first move the
exercise SHALL say what to look at without naming the move; afterwards it SHALL explain why the line works in that
position, and its moves SHALL step the board through the line with the plan drawn.

#### Scenario: A right first move
- **WHEN** the user finds the first move of an exercise
- **THEN** the opponent replies and the exercise waits for the next move instead of being marked as solved

### Requirement: Unlimited practice is easy to find
Every topic SHALL show an "Unlimited practice" button in its header, apart from the lesson and exercise tabs. Once all
five exercises are solved the button SHALL also stand beside the one for the next topic.

#### Scenario: Topic finished
- **WHEN** the fifth exercise is solved
- **THEN** "Unlimited practice" and "Next topic" are shown side by side

### Requirement: Pawn structures teach the plans of both sides
The middlegame page SHALL have a part for tactics and a part for pawn structures. Each structure SHALL show its bare
pawns with the plans and key squares of White or Black drawn on the board, which openings it comes from, who wants to
trade pieces and the common mistake. Its address SHALL open the same structure again.

#### Scenario: Looking at Black's plans
- **WHEN** the user opens a structure and chooses Black's plans
- **THEN** the board turns to Black and shows Black's arrows, key squares and three plans

### Requirement: Structures are played, then practised
Each structure SHALL have a model master game played move by move with the reason for each move, and a practice where
only the goal of each move is shown. In practice the move SHALL stay hidden until it is found or the user asks to see
it, and another move SHALL be answered with a hint to the goal instead of being called a mistake. A structure counts
as done once both are played to the end; skipping does not count.

#### Scenario: Another move in practice
- **WHEN** the user plays a move the game did not
- **THEN** the piece goes back and the user is told that the game went another way, without seeing the move

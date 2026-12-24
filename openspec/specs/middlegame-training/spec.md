# middlegame-training Specification

## Purpose

Middlegame study: tactical motifs learned from a played lesson, five rising exercises and unlimited themed practice.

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

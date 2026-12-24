# line-concepts Specification

## Purpose

Attacking and defensive strategic plans for both White and Black on any repertoire position, derived from curated opening knowledge, pawn structure, and positional cues.

## Requirements

### Requirement: Line concepts show attacking and defensive plans for both sides
The repertoire builder SHALL display attacking and defensive concepts for both White and Black for any position in a repertoire line, using curated opening plans when matched and pawn-structure/positional analysis as fallback.

#### Scenario: Known ECO opening line
- **WHEN** the user navigates to a recognized opening such as the Sicilian Defense or Italian Game
- **THEN** the concepts panel shows curated attacking and defensive plans for both White and Black

#### Scenario: Offbeat or custom line
- **WHEN** the user navigates to a position without a curated opening entry
- **THEN** the concepts panel derives attacking and defensive guidance from the position's pawn structure and king safety

### Requirement: Structure plans belong to the right side
A plan taken from the pawn structure SHALL be shown for the side that has that structure. In the Hedgehog and
Sicilian structures that side is the one with the d6 pawn.

#### Scenario: Najdorf with ...e5
- **WHEN** the position has the d6 and e5 pawns against e4
- **THEN** White's plan is to occupy d5 and Black's plan is to contest it

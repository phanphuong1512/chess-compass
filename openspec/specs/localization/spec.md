# localization Specification

## Purpose

Which language the app shows, how a user changes it, and that every text is translated.

## Requirements

### Requirement: Vietnamese by default, English on request
The interface SHALL be in Vietnamese unless the user chose English. The choice SHALL be stored in a cookie and applied on the first render, including the page title and `<html lang>`.

#### Scenario: First visit
- **WHEN** a visitor without a language cookie opens the app
- **THEN** the interface and the page title are in Vietnamese

#### Scenario: Switching
- **WHEN** the user picks English in the sidebar settings menu
- **THEN** the interface switches to English and stays English on the next visit

### Requirement: Complete translations
Every user-facing string SHALL have a Vietnamese translation that keeps its placeholders, using the chess terms of the Vietnamese chess community.

#### Scenario: Missing translation
- **WHEN** code adds a `t('…')` key without a Vietnamese entry
- **THEN** the test suite fails

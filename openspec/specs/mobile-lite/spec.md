# mobile-lite Specification

## Purpose

Low-weight mobile workspace defaults (paused auto-WASM engine and skipped desktop-only panels on phone viewports) and standalone PWA Web App Manifest support.

## Requirements

### Requirement: Mobile devices default to low-weight mode and support PWA installation
The application SHALL disable automatic local Stockfish WASM evaluation by default on mobile viewports (`< 768px`) when no user preference is saved, SHALL avoid mounting desktop-only workspace panels on mobile, and SHALL serve a standalone Web App Manifest at `/manifest.webmanifest`.

#### Scenario: First visit on a phone
- **WHEN** a user with no saved engine settings opens the repertoire workspace on a viewport narrower than 768px
- **THEN** live local Stockfish WASM starts disabled until explicitly enabled by the user

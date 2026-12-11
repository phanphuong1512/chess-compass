## Why

The owner asked for the Appearance tab's first card to be split in half: colour theme on one side,
language on the other. The spec still placed language in the Account tab, where it no longer is.

## What Changes

- Appearance opens with two cards side by side (stacked on phones): Color theme and Language.
- Language is picked from two buttons (Tiếng Việt, English); the sidebar menu keeps its own picker.
- The dark-mode switch keeps a 2px inset on every side and the page repaints after the knob lands.

## Impact

- `components/study/SettingsView.tsx`, `components/study/SettingsMenu.tsx`

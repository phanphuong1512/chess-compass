## Why

The owner asked for a language switch between Vietnamese and English, Vietnamese by default,
with chess terms as the Vietnamese chess community uses them and natural (not word-for-word) phrasing.

## What Changes

- `lib/i18n`: English source text as keys (gettext style), Vietnamese dictionary, `{name}` placeholders,
  English/Vietnamese plural helper, locale-aware number and date formatting. No new dependency.
- Locale in a `cc_locale` cookie (default `vi`), read by the root layout for `<html lang>` and page metadata,
  so the first paint is already in the right language.
- Language (Tiếng Việt / English) and theme (light / dark) in one settings menu at the bottom of the sidebar.
- Every UI string goes through `t()`. A test fails when a literal key has no Vietnamese entry or a
  translation drops a placeholder.

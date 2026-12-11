## Why
The owner asked for a Settings page like ChessAtlas. Public name, theme and language were only in
the account menu, linked game accounts only on the Games page, the board look could not be
changed, and there was no way to delete an account.

## What Changes
- New `/settings` page with three tabs (tab kept in the URL hash):
  - Account: Google avatar (read-only), email (read-only), public name with save, language,
    and a danger zone to delete the account after typing the email.
  - Appearance: dark-mode switch; board theme (10 colour pairs) and board coordinates, saved on
    this device and applied to every board at once, before paint on reload.
  - Connections: add (checked against Chess.com / Lichess) and remove game sync accounts, the
    same device-local list the Games page uses.
- `DELETE /api/account` with `{ confirm: <email> }`: deletes every row the user owns
  (`lib/db/accountRepository.ts`) and the users row, then clears the session cookie.
- Account menu gets a Settings link.

Left out, on purpose: avatar upload (no image storage), piece sets (only cburnett is bundled),
notifications (no email sending) and billing (no plans).

## Impact
- Code: components/study/{SettingsView,useBoardPrefs,ChessBoard,StudySidebar,StudyWorkspace},
  app/(workspace)/settings, app/api/account, lib/db/accountRepository.ts, lib/board/prefs.ts,
  app/layout.tsx (head script), lib/navigation/routes.ts.
- No schema change.

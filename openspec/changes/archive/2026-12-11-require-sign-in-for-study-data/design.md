## Decisions

- **Sign-in wall, not paywall.** Everything stays free; the only price is a Google account.
- **Guests see the shape, not the detail, in Scout.** The Openings section (what the opponent plays)
  stays open so Scout is still useful before a game; the blurred sections show that more exists.
- **401 is not an error.** The client treats it as an empty account, so a signed-out visitor never
  sees another account's or an old anonymous cache in that browser.
- **Local-first stays for signed-in users.** `createRepertoireInD1` keeps the local copy on a
  network or 5xx failure and throws `SignInRequiredError` only on 401 (fix 3145a31).

## Out of scope

Migrating repertoires that a visitor created anonymously before this change into their account:
they stay in that browser's IndexedDB and are not shown.

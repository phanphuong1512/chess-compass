## Why

The owner asked that the leaderboard show each player's Google name and picture instead of a random
name and initials, while players can still type another name and pick an animal avatar instead.

## What Changes

- No more random names at sign-in. A player is shown under the name they typed, or else their Google
  name. Names that were given out at random before (pattern `AdjectiveNoun123`) give way to the Google name.
- The leaderboard, the account card and Settings show the Google picture (https, googleusercontent.com only),
  or an animal avatar the player picked (cat, dog, rabbit, bird, squirrel, turtle, fish, snail), or the initial.
- Settings › Account: avatar picker, name field with the Google name as placeholder, and "Use my Google name".
  Typed names: 2-30 letters (any script), digits, spaces, `_`, `-`, `.`; still unique, case-insensitive.
- `PUT /api/leaderboard` takes `{ name?, avatar? }`; `GET ?me=1` adds avatar, customName, googleName, avatarChoice.
- Migration `0007_user_avatar.sql` adds `users.avatar` (NULL = Google picture). Additive only.

## Impact

- Privacy: Google names and pictures are now visible to every signed-in player (owner decision).
  Settings says so next to the name and avatar. Emails and ids still never leave the server.
- A human applies `0007_user_avatar.sql` remotely before deploy.

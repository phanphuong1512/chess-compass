## 1. Server

- [x] 1.1 Migration 0008 (`linked_accounts`, `users.onboarded_at`)
- [x] 1.2 `lib/db/linkedAccountsRepository.ts` + tests; account deletion covers the table
- [x] 1.3 `/api/account/linked-accounts` GET/PUT

## 2. Browser

- [x] 2.1 `connectedAccounts.ts`: server sync, merge, push on write, clear on sign-out
- [x] 2.2 Onboarding for new signed-in users; typed usernames saved; skip recorded
- [x] 2.3 Statistics connect card; Mistake review saves loaded accounts to Settings

## Notes

- 2026-12-12 claude: done; next: owner applies `npx wrangler d1 migrations apply chess-compass-db --remote` (0008) before deploy; open: signed-in flows not checked in a browser (no Google sign-in in the agent sandbox).

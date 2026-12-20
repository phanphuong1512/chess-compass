## 1. Database

- [x] 1.1 Migration 0010: `study_xp_days` + backfill + trigger, `users.study_rev`, drop four indexes
- [x] 1.2 Account deletion removes `study_xp_days` rows

## 2. Server

- [x] 2.1 Leaderboard reads `study_xp_days`; one cached board for all periods
- [x] 2.2 Revision bump in every move/card/repertoire-delete write; `rev` in responses
- [x] 2.3 `GET /api/study/moves?rev=`, `?part=edges`, `?part=cards`; nodes read by id
- [x] 2.4 Upsert for learned imports, no read-back for batch imports, cheaper orphan-card clean-up
- [x] 2.5 `/api/usage` no longer counts lines
- [x] 2.6 Tests: paging, revision, clean-up, XP kept after delete; leaderboard tests unchanged and green

## 3. Client

- [x] 3.1 `fetchGraphFromD1`: revision check, paged download, stored revision kept by card writes
- [x] 3.2 Build-from-games import goes through the chunked `batchRecordMovesInD1`

## 4. Ops

- [x] 4.1 Workers Logs enabled in wrangler.jsonc
- [ ] 4.2 Owner: apply 0010 remotely, deploy, then compare D1 rows read/written and 1102 count after a week

## Notes

- 2026-12-20 claude: owner asked to check whether the 1102 fixes of 15–17/12 were enough and to optimise
  every Free plan limit; measured with Cloudflare analytics (proposal.md) and did 1–3. Owner asked that
  user experience stays the same: only visible change is XP kept after deleting lines. next: 4.2; open: none

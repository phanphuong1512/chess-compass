## 1. Fetching

- [x] 1.1 Chess.com archives by date window, newest first, early stop at the limit, retry with backoff, error on a missing month
- [x] 1.2 Lichess export without a small max, streamed with progress
- [x] 1.3 `fetchAndIndexOpponent`: null limit = all (safety cap 5,000), `limitReached` on the sample

## 2. UI

- [x] 2.1 Game limit 100 / 500 / 2,000 / All (default All), remembered, also in the report's filters
- [x] 2.2 Progress line while downloading; note when the limit cut the period
- [x] 2.3 Period presets 1 year and 2 years

## 3. Checks

- [x] 3.1 Tests for archive window, retry, streaming, limit reporting
- [x] 3.2 Real run, 2-year window: Chess.com 761 games (was 100), Lichess 1,314 games (was 100)

## Notes

- 2026-12-09 claude: all tasks done; next: archive; open: none

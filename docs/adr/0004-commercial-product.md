# 0004. Chess Compass is a commercial product

- Status: accepted
- Date: 2026-12-11
- Deciders: repo owner

## Context

The product was described as non-profit: "nothing is ever paid", no paywall or upsell surfaces.
The owner now runs it for profit. No paid plan, price or payment provider exists yet.

## Decision

Chess Compass is a commercial product and may add paid plans. Until a change adds one, every
feature stays free with a Google account, and no screen shows prices, plans or upgrade prompts.
Any paid plan arrives as its own OpenSpec change (what is paid, how payment works, what a free
user keeps) and the specs say so at that point.

## Consequences

- Product docs (`PRODUCT.md`, `.impeccable/surfaces/`) no longer promise that nothing is paid.
- Archived change proposals that say "non-profit" are history and stay as written.
- Before charging money, the third-party terms must be checked for commercial use: the
  Chess.com public API terms, Lichess API and database terms, and the GPL source obligations for
  the Stockfish WASM build shipped in `public/stockfish/`.
- Honest-numbers rules still hold: no invented prices, customers or claims in the UI.

## Terms check (2026-12-11)

Read from sources this environment could reach; lichess.org and chess.com pages refuse automated
reads, so those were not checked.

- Lichess database exports (games, puzzles, evaluations), per the source of database.lichess.org
  (`lichess-org/database`, `web/index.html.tpl`): "released under the Creative Commons CC0
  license. Use them for research, commercial purpose, publication, anything you like." Commercial
  use of the exports is fine.
- Lichess API docs (`lichess-org/api`, `doc/specs/lichess-api.yaml`): every request "MUST include a
  `User-Agent` header with your website URL, or the name of your application, or a contact email";
  all requests are rate limited; "Only make one request at a time"; wait a minute after a 429.
  No commercial-use clause in the API docs. Our server requests send `ChessCompass/1.0`, which
  names the app; adding the site URL would be better once there is a public domain.
- Not yet read: Lichess terms of service, Chess.com user agreement, Chess.com Published-Data API
  page, Chess.com trademark rules. A human must read these in a browser before charging money.

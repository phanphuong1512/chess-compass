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

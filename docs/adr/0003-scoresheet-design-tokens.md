# 0003. Semantic colour tokens with light and dark themes, Archivo as the UI typeface

- Status: accepted
- Date: 2026-12-09
- Deciders: repo owner, Claude Code session

## Context

The UI used about 3,600 raw Tailwind colour utilities (`bg-gray-900`, `text-amber-400`,
`bg-[#141B29]` …) on a single dark "obsidian and amber" palette, with gradients, glows and
uppercase mono labels. Changing the look meant editing every component, a light theme was
impossible, and several screens showed fabricated numbers. The owner asked for a
whole-project rebuild that is more readable and chart-led.

## Decision

- All colours are semantic CSS variables in `app/globals.css` (`canvas`, `surface`,
  `fg`, `ink`, `mark`, `win`, `draw`, `loss`, `rail` …), defined in oklch for a light
  "Paper" theme on `:root` and a dark "Carbon" theme on `:root[data-theme='dark']`.
  Tailwind 4 maps them with `@theme inline`, so components write `bg-surface`,
  `text-fg-2`, `bg-ink`.
- The theme follows `prefers-color-scheme`; a sidebar toggle pins it in localStorage
  (`cc_theme`). A blocking inline script in `app/layout.tsx` applies it before paint.
- The UI typeface is Archivo Variable, self-hosted via `@fontsource-variable/archivo`
  (OFL-1.1, pinned 5.3.1). Its width axis gives a narrow cut for headings and figures
  without a second family, and self-hosting keeps the Workers deploy free of a font CDN.
- Charts are small dependency-free React components (`components/study/charts.tsx`), not
  a chart library.
- `DESIGN.md` is the reference; `impeccable detect` checks code against it.

## Consequences

- A new screen gets both themes for free as long as it uses token classes. Raw palette
  classes (`bg-slate-800`, hex values) are now a review smell.
- Piece colours (`side-w`, `side-b`) and chessground arrow colours stay fixed across
  themes on purpose.
- One more runtime dependency (font files, about 100 KB per width/weight range served on
  demand).
- Screens must be checked in both themes before shipping.

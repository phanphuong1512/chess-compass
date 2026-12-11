---
name: Chess Compass (Scoresheet)
description: Opening repertoire trainer that reads like a well-kept tournament scoresheet, in Paper (light) and Carbon (dark)
colors:
  # Paper (light). Carbon (dark) values live in app/globals.css under :root[data-theme='dark'].
  canvas: "oklch(0.968 0.006 258)"
  surface: "oklch(0.995 0.002 258)"
  raised: "oklch(1 0 0)"
  sunken: "oklch(0.942 0.008 258)"
  fg: "oklch(0.25 0.035 266)"
  fg-2: "oklch(0.43 0.03 266)"
  fg-3: "oklch(0.53 0.026 266)"
  line: "oklch(0.895 0.01 260)"
  line-strong: "oklch(0.8 0.016 260)"
  ink: "oklch(0.48 0.19 266)"
  ink-strong: "oklch(0.41 0.19 266)"
  on-ink: "oklch(0.99 0.004 260)"
  mark: "oklch(0.925 0.135 102)"
  on-mark: "oklch(0.25 0.035 266)"
  win: "oklch(0.55 0.13 155)"
  draw: "oklch(0.64 0.02 262)"
  loss: "oklch(0.56 0.19 25)"
  warn: "oklch(0.66 0.15 62)"
  rail: "oklch(0.27 0.075 266)"
  rail-fg: "oklch(0.97 0.008 260)"
  side-w: "#f3f4f7"
  side-b: "#262a34"
  board-light: "#e6ebf2"
  board-dark: "#8da2bf"
  # Board annotation brushes (chessground arrows and circles), board content only
  arrow-good: "#22C55E"
  arrow-info: "#3B82F6"
typography:
  family: "'Archivo Variable', system-ui, sans-serif (width axis 62 to 125)"
  narrow: "font-stretch 88%, used for headings and big figures (.font-narrow)"
  ramp:
    2xs: "11px / 16px (labels, table meta; the floor, nothing smaller)"
    xs: "12px / 16px"
    sm: "14px / 20px (body default in dense panels)"
    base: "16px / 24px"
    lg: "18px / 28px"
    xl: "20px / 28px"
    2xl: "24px / 32px (view titles)"
    3xl: "30px / 36px (scout profile name, headline figures)"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  base: "4px grid (Tailwind default)"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    hoverBackgroundColor: "{colors.ink-strong}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.lg}"
  button-secondary:
    backgroundColor: "transparent"
    border: "1px {colors.line-strong}"
    textColor: "{colors.fg}"
---

# Design system: Scoresheet

## Idea

A chess player's most trusted document is the scoresheet: numbered moves in a grid,
written in ballpoint, with the move that mattered circled or highlighted afterwards.
Chess Compass borrows that object instead of a generic "dark dashboard" look.
Moves are set in numbered cells, the key move gets a highlighter stroke, and
interactive ink is ballpoint blue. The rest of the page stays quiet so the board and the
numbers carry the screen.

Mode: **Operate.** People come here to drill, scout and review, often minutes before a
game. Density is welcome, decoration is not.

## Themes

Two themes share one set of semantic names. Components use only those names
(`bg-surface`, `text-fg-2`, `border-line`, `bg-ink`…), never raw colours.

| Theme | Feel | When |
|---|---|---|
| Carbon | blue-black carbon copy, deep ink-blue rail | default |
| Paper | cool off-white sheet, same rail tone | chosen with the toggle |

Carbon (dark) is the default. The Theme control in the sidebar settings menu (gear, next to the account) switches to Paper and
stores the choice as `cc_theme` in localStorage. A pre-paint script in `app/layout.tsx`
sets `<html data-theme>` so there is no flash. Tailwind's `dark:` variant keys off that
attribute.

## Colour roles

- **canvas / surface / raised / sunken**: page, panels, popovers, wells (inputs, tracks).
  Panels are separated by a 1px `line`, not by shadows.
- **fg / fg-2 / fg-3**: primary text, secondary text, meta. All three pass 4.5:1 on
  surface in both themes.
- **ink**: the one interactive colour (buttons, links, focus ring, selected tab, current
  nav). If something is blue, you can press it or it is selected.
- **mark**: canary highlighter. Only for the move or value that matters on a sheet
  (`.mark-move`), and text selection. Never a button colour.
- **win / draw / loss**: results, always in that order and always from the side of the
  player whose games are shown: their wins are green, their losses red, in Scout as
  everywhere else. Green never means "bad for them". Words, not colour,
  say what a figure means for the reader.
- **warn**: time trouble, streak flames, low-sample warnings.
- **rail**: the sidebar, a deep ink-blue band that frames the sheet in both themes.
- **side-w / side-b**: the colour of White and Black pieces in eval bars and
  White/draw/Black bars. Theme-independent, because White is white.

## Type

Archivo Variable, self-hosted (`@fontsource-variable/archivo`, OFL-1.1). Its width axis
gives one family two voices: normal width for reading, `font-narrow` (88%) for headings
and big figures, so numbers stay compact without a second typeface.

- Sentence case everywhere. No uppercase eyebrow labels, no letter-spaced caps.
- `tabular-nums` on every number that sits in a column or changes.
- Monospace is not used for UI labels. Move text uses the same family with tabular
  figures.
- 11px (`text-2xs`) is the smallest size in the product.

## Layout

- Sidebar rail 232px on desktop, a drawer under 768px. Nav groups follow the training
  loop: Prepare, Train, Review, Community.
- Views open with a plain `h2` title and one sentence that says what the view is for.
  No icon tiles beside headings.
- Content max width 1280px, panels on a 4px grid, 16 to 24px gutters.

## Data display

Charts live in `components/study/charts.tsx` and are plain HTML/CSS with `role="img"` or
`<figure>` captions, so they theme for free:

- `StackedBar` for a whole split into parts (repertoire mix, opening frequency).
- `ColumnChart` for small series (7-day review forecast, mistakes by phase, seconds per
  move). Empty data renders a dashed box with a sentence, never a blank axis.
- `ResultBar` / dossier `ResultBar` for win/draw/loss.
- `Meter` for a single value against a range (predictability, clutch score).
- `MoveSheet` (dossier) for move sequences: numbered cells, key move in `.mark-move`.

Every block of figures opens with its conclusion: Scout shows a one-sentence headline,
five verdicts (strength / average / leak / no data, with the figure behind each) and a
"What this says" list per section, generated by `lib/chess/dossier/insights.ts`. Numbers
support a sentence; they are never the only output.

Rules: label values directly instead of relying on a legend; show the sample size next to
any percentage; fade buckets with too few games instead of hiding them.

## Shape, depth, motion

- Radius: 8px on controls, 12px on panels, full only for pills and dots.
- Resting cards have no shadow. Only overlays (menus, dialogs, popovers) get
  `shadow-2xl` over a `scrim`.
- No gradients, glow or glass. The one gradient in the system is the `.mark-move`
  highlighter stroke.
- Motion is for state change only: 150ms colour and opacity transitions. Never animate
  width or height in lists. `prefers-reduced-motion` turns animation off.

## Board

Chessground with the cburnett pieces on a blue-grey board (`board-light` /
`board-dark`, drawn as a conic-gradient so it scales cleanly). Arrow brushes keep
chessground's green/blue/red/yellow, because those are chess conventions.

## Sign in with Google
Every sign-in control is `GoogleSignInButton` (`components/study/AuthGate.tsx`): Google
Identity's own material button, light theme, pill shape (`.gsi-material-button` in
`app/globals.css`). Its white fill, `#747775` border and Roboto label are Google's brand rules
and the one place the Scoresheet palette does not apply. Do not restyle it per screen.

## Don'ts

- Inter, purple gradients, glassmorphism, a single acid accent on black.
- Identical icon-card grids, "A · B · C" dot chains, uppercase eyebrows, emoji icons.
- Fake numbers. Anything not measured from the user's data is labelled as sample or not
  shown.
- Blurred or locked stats, except the one sign-in preview: Scout sections after Openings blur for
  signed-out visitors behind a solid sign-in card. Nothing is ever behind a payment.

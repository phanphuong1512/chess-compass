---
name: Chess Compass (Tactile Board)
description: Opening repertoire trainer in warm charcoal and light stone with tactile 3D push-buttons and Be Vietnam Pro typography
colors:
  # Paper (light). Carbon (dark) values live in app/globals.css under :root[data-theme='dark'].
  canvas: "#f4f3ef"
  surface: "#ffffff"
  raised: "#ffffff"
  sunken: "#eae8e3"
  fg: "#262421"
  fg-2: "#57544f"
  fg-3: "#6a665f"
  line: "#dedbd4"
  line-strong: "#c5c1b8"
  ink: "#538324"
  ink-strong: "#46711d"
  on-ink: "#ffffff"
  mark: "#f4dc6a"
  on-mark: "#262421"
  win: "#538324"
  draw: "#8b8882"
  loss: "#c94e3f"
  warn: "#d4942a"
  rail: "#22201e"
  rail-fg: "#f3f2ef"
  side-w: "#f8f7f4"
  side-b: "#383633"
  board-light: "#eeeed2"
  board-dark: "#769656"
  # Board annotation brushes (chessground arrows and circles), board content only
  arrow-good: "#22C55E"
  arrow-info: "#3B82F6"
typography:
  family: "'Be Vietnam Pro', system-ui, sans-serif (weights 400–800)"
  narrow: "font-weight 700 geometric display/headings (.font-narrow)"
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
    rounded: "{rounded.xl}"
    shadow: "inset 0 -3px 0 0 var(--ink-lip)"
  button-secondary:
    backgroundColor: "var(--btn-bg)"
    textColor: "{colors.fg}"
    rounded: "{rounded.xl}"
    shadow: "inset 0 -3px 0 0 var(--btn-lip), inset 0 1px 0 0 var(--btn-top)"
---

# Design system: Tactile Board & Scoresheet

## Idea

Chess Compass pairs the dense structure of a tournament scoresheet with warm-charcoal surfaces, crisp geometric `Be Vietnam Pro` typography, pill segmented switchers, bordered keyboard keycaps, and tactile 3D push-buttons (`btn-primary`, `btn-tactile`, `btn-danger`) whose bottom lip depresses on click.

Mode: **Operate.** People come here to drill, scout and review, often minutes before a game. Density and clear tactile affordance come first.

## Themes

Two themes share one set of semantic names. Components use only those names (`bg-surface`, `text-fg-2`, `border-line`, `bg-ink`…), never raw colours.

| Theme | Feel | When |
|---|---|---|
| Carbon | warm charcoal `#262421` canvas, `#302e2b` surfaces, `#81b64c` tactile green | default |
| Paper | warm stone `#f4f3ef` sheet with `#ffffff` panels and `#538324` green | chosen with the toggle |

Carbon (dark) is the default. The Theme control in the sidebar settings menu (gear, next to the account) switches to Paper and
stores the choice as `cc_theme` in localStorage. A pre-paint script in `app/layout.tsx`
sets `<html data-theme>` so there is no flash. Tailwind's `dark:` variant keys off that
attribute.

## Colour roles

- **canvas / surface / raised / sunken**: page, panels, popovers, wells (inputs, tracks).
  Panels are separated by a 1px `line`, not by shadows.
- **fg / fg-2 / fg-3**: primary text, secondary text, meta. All three pass 4.5:1 on
  surface in both themes.
- **ink**: tactile green interactive colour (primary push-buttons, active highlights, focus ring, current nav).
- **mark**: canary highlighter. Only for the move or value that matters on a sheet (`.mark-move`), and text selection. Never a button colour.
- **win / draw / loss**: results, always in that order and always from the side of the player whose games are shown: their wins are green, their losses red, in Scout as everywhere else. Words, not colour, say what a figure means for the reader.
  Their chips use the matching `--win-lip` / `--draw-lip` / `--loss-lip`. Move grades have one colour each, `CLASSIFICATION_META.dotColor`, the same as the grade's icon.
- **warn**: time trouble, streak flames, low-sample warnings.
- **rail**: the sidebar, a warm dark band (`#1e1c1a` / `#22201e`) framing the workspace in both themes.
- **side-w / side-b**: the colour of White and Black pieces in eval bars and White/draw/Black bars.

## Type

`Be Vietnam Pro`, loaded via `next/font/google` with full Latin and Vietnamese diacritics (`400`, `500`, `600`, `700`, `800`).

- Sentence case everywhere. No uppercase eyebrow labels, no letter-spaced caps.
- `tabular-nums` on every number that sits in a column or changes.
- Body text sits at medium `500`, with buttons and tab pills at bold `600–700` for high legibility.
- `11px` (`text-2xs`) is the smallest size in the product.

## Layout

- Sidebar rail 232px on desktop, a drawer under 768px. Nav groups follow the training
  loop: Prepare, Train, Review, Community.
- Every page opens with `PageHeader`: the title, one sentence on what the page is for, its actions. On phones the
  top bar shows that same title, so the header keeps it for screen readers only. Menu, top bar and page use one name.
- One green button per screen part, for the main action. A chosen tab, filter or segment is neutral
  (`seg-tab-active` or `bg-raised`), and a button repeated on every row is `btn-tactile`.
- A lesson list names the next lesson in a `NextUpButton`.
- Phone bottom bar: four main sections and Menu, which is marked when the open page is one it holds.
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
- Bottom-right notices all use `components/study/CornerNotice.tsx` (icon tile, title, one line of
  text, optional actions, close). They stack in one column; never position a notice by hand.
- No gradients, glow or glass. The one gradient in the system is the `.mark-move`
  highlighter stroke.
- Motion is for state change only: 150ms colour and opacity transitions. Never animate
  width or height in lists. `prefers-reduced-motion` turns animation off.

## Logo

`BrandMark`: a king whose cross is a four-point compass star. It has no background; the king takes the text
colour and the star is green. The favicon follows the browser's light or dark theme. Only home-screen
icons get a filled square, in charcoal.

## Board

Chessground with the cburnett pieces on a blue-grey board (`board-light` /
`board-dark`, drawn as a conic-gradient so it scales cleanly). Arrow brushes keep
chessground's green/blue/red/yellow, because those are chess conventions.

## Sign in with Google
Every sign-in control is `GoogleSignInButton` (`components/study/AuthGate.tsx`): Google
Identity's own material button, light theme, pill shape (`.gsi-material-button` in
`app/globals.css`). Its white fill, `#747775` border and Roboto label are Google's brand rules
and the one place the Scoresheet palette does not apply. Do not restyle it per screen.
Owner exception (2027-01-02): `.gsi-raised` gives it, and "Continue as", the lip and press of `btn-tactile`, in grey.

## Don'ts

- Inter, purple gradients, glassmorphism, a single acid accent on black.
- Identical icon-card grids, "A · B · C" dot chains, uppercase eyebrows, emoji icons.
- Fake numbers. Anything not measured from the user's data is labelled as sample or not
  shown.
- Blurred or locked stats, except the one sign-in preview: Scout sections after Openings blur for
  signed-out visitors behind a solid sign-in card. Nothing is ever behind a payment.

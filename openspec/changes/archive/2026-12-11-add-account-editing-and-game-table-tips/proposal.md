## Why

The owner found four rough spots:
- To add or drop an account after a Scout report, the user had to leave the report and type every account again; five accounts was also too few for someone with many.
- The Games table was cluttered: native selects looked different in each browser, the White/Black dots were invisible, clocks showed "600", and badges such as "Opp. off-book" had no explanation.
- Mistake review had only a period select, while Scout had the full filters, and its form was not centred like Scout's.
- The account form did not fit one screen on shorter displays.

## What Changes

- **Accounts button** (`AccountsPopover`) on the Scout report, the builder's scout panel and the loaded Mistake review:
  - remove accounts, add accounts (each is checked to exist first), then "Analyse again" once;
  - the limit goes from 5 to 10 accounts.
- **Games table**:
  - one styled filter select, highlighted while it filters;
  - fixed columns;
  - a time-class icon and clock ("10+0");
  - real white and black side dots; the user's own name in bold.
- **Games table result column**:
  - each side's score next to its name, and a +/−/= mark;
  - the rating change when the PGN records it (Lichess `WhiteRatingDiff` / `BlackRatingDiff`).
- **Games table repertoire column**: the repertoire name, then a status line ("In book · 3 moves", "Opp. off-book · move 2", "You left the book · move 4", "Off-book").
- **Explanations**: every status gets an explanation in a tip that follows the mouse (`CursorTip`), on keyboard focus, or on tap.
- **Mistake review form**:
  - uses the same inline filters as Scout (time control, period, latest-games limit, rated only);
  - is centred like Scout's; once loaded it is replaced by a bar with "Change accounts or filters", Accounts and Reload.
- **Fitting one screen**: lower platform tiles, less top space, and "Rated games only" moved beside the submit button, so the form fits a 1536×730 or 1366×768 screen.

## Impact

UI in `components/study/*`; new pure helpers `lib/chess/gameResult.ts` and `clockLabel` in `scoutFilters.ts` with tests. No storage or API change.

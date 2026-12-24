## Why
The owner asked for a full UI and UX overhaul. A review of all 16 pages on desktop and phone found: titles shown
twice on phones and named differently in the menu; forty equal green buttons on Games; lesson lists with no next
step; Mistake review asking to start an analysis that was already running; finished items in front of open ones;
labels cut to "4.."; text on green buttons below AA contrast in the dark theme.

## What Changes
- One page header, one name per page, a Menu entry in the phone bottom bar.
- Middlegame and Endgames name the next lesson; Endgames opens on the learner's chapter instead of all 88.
- Mistake review shows progress while it searches.
- Open steps and earned achievements first; repertoire cards drop the figure that repeated the progress count.
- Green only for the main action; chosen tabs are neutral. Dark text on green in the dark theme, stronger grey text.

## Impact
- Spec: workspace-ui (new). Code: page views under components/study, app/globals.css, DESIGN.md. No API or schema change.

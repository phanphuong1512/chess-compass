## Why
The owner wants the first visit to be the best part of the product. The first screen was a form with no
board, five equal choices, unexplained jargon and a sample verdict nobody had checked. On phones its header
overflowed. After signing in, people had to type their username again.

## What Changes
- A five-move Italian Game lesson is playable at once, without an account, and ends with plan arrows.
- One username field with a Chess.com / Lichess switch and an active main button; quiet links for the rest.
- The result leads with the one opening that cost the most points and links to its Library course.
- Openings scored 50% or better no longer count as costing points.
- The linked account is remembered through sign-in and in "Build from my games".
- Visitors no longer wait for study data requests that always answer 401; the first paint shows the logo.

## Impact
- Spec: user-settings. Code: OnboardingView, TryLineBoard, WorkspaceSkeleton, StudyWorkspace, AuthGate,
  BuildFromGamesModal, lib/chess/tryLine.ts, lib/chess/onboardingInsights.ts. No schema or API change.

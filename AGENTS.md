# AGENTS.md — Chess Compass

This is the single source of instructions for every coding agent on this repo
(Claude Code, Google Antigravity, Codex, Cursor, …). `CLAUDE.md` and `GEMINI.md`
only point here. Change rules **here**, never in a tool-specific file.

## 1. What this project is

Chess opening repertoire trainer: repertoires as a transposition-aware DAG,
spaced-repetition drills (step ladder / FSRS-6), Lichess + Chess.com game sync
with deviation detection, and in-browser Stockfish game review.

- Product context: `PRODUCT.md` · Visual system: `DESIGN.md` (read both before UI work)
- **Behaviour source of truth: `openspec/specs/`** (see §4)

## 2. Stack & commands

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind 4 ·
chess.js + chessground · Dexie (IndexedDB) · Cloudflare Workers via OpenNext + D1 ·
Stockfish 19 WASM in `public/stockfish/`.

| Task | Command |
|---|---|
| Install | `npm install` |
| Dev server | `npm run dev` (http://localhost:3000) |
| Type check | `npm run typecheck` |
| Unit tests | `npm test` (node:test via tsx, files `**/__tests__/*.test.ts`) |
| Validate specs | `npm run spec:validate` |
| All checks before a PR | `npm run check` |
| Cloudflare build / deploy | `npm run build` to test the build; a push to `main` deploys by itself (see §8a) |

## 3. Where things live

```
app/                 Next.js routes; app/api/* = server routes (auth, study/*, lichess, puzzles)
components/study/    UI for the /study workspace (one component per file, PascalCase)
components/icons/    SVG icon components
lib/chess/           Domain logic: dag.ts, deviations.ts, gameReview.ts, stockfish.ts, pgnParser.ts …
lib/fsrs/            SRS scheduler
lib/db/              Dexie (index.ts), D1 adapter (d1.ts), client sync (client.ts)
lib/api/             Lichess / Chess.com clients
lib/auth/            Google OAuth + JWT session
types/chess.ts       Shared domain types — extend here, do not redeclare
migrations/          D1 schema as wrangler migrations (NNNN_name.sql, applied in order)
lib/db/studyRepository.ts  All D1 study queries, always scoped to one user
openspec/            Specs (truth) + change proposals (work in progress)
lib/seo/              Static opening guides for search engines (written to public/ by scripts/seo/build.ts)
docs/adr/            Architecture decision records
.agents/skills/      Shared agent skills (Antigravity reads here; .claude/skills symlinks here)
```

## 4. Workflow: spec-driven with OpenSpec

`openspec/specs/<capability>/spec.md` describes how the system behaves **today**.
`openspec/changes/<change-id>/` holds a proposed change until it ships.

Use a change for any new feature, behaviour change, schema/API change, or work
that touches more than ~3 files. Small bug fixes, refactors with no behaviour
change, copy and styling tweaks can skip it.

1. **Propose** — skill `openspec-propose` (Claude: `/openspec-propose <idea>`;
   Antigravity: ask to "openspec propose …"). Creates `proposal.md`, `design.md`,
   `tasks.md` and delta specs. Planning only, no code. Run `npx openspec validate <id> --strict`.
2. **Review** — the *other* person reviews the proposal (PR or chat) before code is written
   for anything non-trivial.
3. **Apply** — skill `openspec-apply-change`. Work through `tasks.md`, ticking `- [x]`
   as each task is done. `tasks.md` is the live progress record: whoever picks the
   change up next reads it first.
4. **Archive** — after merge, skill `openspec-archive-change` merges the deltas into
   `openspec/specs/` and moves the change to `openspec/changes/archive/`.

Rules:
- The OpenSpec skills call `openspec`; if it is not on PATH use `npx openspec` (it is a dev dependency).
- If code and spec disagree, stop and say so; do not silently "fix" either one.
- Change ids are kebab-case verbs: `add-opening-explorer-cache`, `fix-srs-lapse-count`.
- Never edit another person's in-progress change without saying so in it
  (add a note under `## Notes` in its `tasks.md`).
- `openspec list` shows active changes — check it at the start of every session.
- For recent context, read the newest dated folders in `openspec/changes/archive/` (proposal + design):
  they say what shipped last, why, and what was left out of scope.
- Small fixes done in an owner session still get a short change (proposal, tasks, delta spec) and are
  archived in the same commit, so the other side sees why the behaviour changed.

## 5. Working together (two people, two agents)

- **Branches**: one branch per change, named `<owner>/<change-id>`
  (e.g. `phuong/add-opening-explorer-cache`). Exception: in the owner's own sessions agents work
  only on `main` (owner, 2026-12-24): commit and push there once `npm run check` passes, and leave
  no session branch behind on GitHub.
  Rebase on `main` before opening a PR.
- **Ownership**: an active change belongs to whoever created its branch. Announce it
  by pushing the proposal early (draft PR) so the other side sees it in `openspec list`.
- **Hot files** — coordinate before editing, they conflict easily:
  `types/chess.ts`, `migrations/`, `lib/db/index.ts` (Dexie versions),
  `package.json` / `package-lock.json`, `app/study/page.tsx`, this file.
- **Dexie schema**: never edit an existing `this.version(n)`; add `version(n+1)`.
- **D1 schema**: add a new file `migrations/NNNN_name.sql`; never edit an applied migration.
  Prefer additive changes; a table rebuild must copy its rows and needs an ADR.
  Test it locally: `npx wrangler d1 migrations apply chess-compass-db --local`.
- **Decisions** that outlive one change (new library, storage model, auth model)
  get an ADR in `docs/adr/` (copy `0000-template.md`).
- **Commits**: Conventional Commits (`feat(review): …`, `fix(srs): …`), and mention the
  change id in the body when there is one.

### Handoff between machines and agents

The same owner works from two machines, Claude Code and Google Antigravity, and the agents
share no chat history. The repo and its change folders are the only channel.

**Start a session**
1. `git pull --rebase origin main`.
2. `node scripts/agent-status.mjs`: branch, divergence, dirty files, active changes with
   progress and their latest notes, and code commits that no change describes.
3. Read `## Notes` in every active change you may touch. Claude Code gets this report
   automatically from its SessionStart hook; other agents run step 2 by hand.

**During work**
- Work under a change (§4). Tick `- [x]` in `tasks.md` as each task finishes, not at the end.
- Commit small, with the change id in the body. Push when a task is finished, not only at the end.

**Leave a session**
1. Push everything. `git status` must be clean and the branch not ahead of `origin`,
   or the note must list what is local-only.
2. Append one line to the active change's `## Notes`:
   `- YYYY-MM-DD <claude|antigravity>: stopped at <task id>; next: <step>; open: <question or none>`
   Notes are append-only. Never rewrite another machine's line.
3. If no change is active (a small fix), put the same line in the commit body.

**Claude and Antigravity (owner, 2026-12-21).** Antigravity's commits are the owner's requests: Claude
reviews them, keeps what they ask for and standardises the rest (change, spec, tests, wording). Where
a decision Claude made earlier and one from Antigravity disagree, Claude's stands unless the owner
says otherwise.

**Conflicts stop work.** If code and spec disagree, or a note shows another machine on the same
task, write a note and ask the owner. Do not pick one side silently.

## 6. Code conventions

- TypeScript strict; no `any` in new code (use `unknown` + narrowing). Import via `@/…`.
- Pure domain logic goes in `lib/`, with no React and no `window` access, so it is testable.
  Components stay thin and call into `lib/`.
- New logic in `lib/` ships with a `node:test` test in a sibling `__tests__/` folder.
- `/api/study/*` routes go through `withStudyUser()` (`lib/api/studyRoute.ts`): 401 when signed
  out, and every query in `lib/db/studyRepository.ts` filters by `user_id`. Never add a query
  without it. Responses are `{ success: true, data }` or `{ error }`; never return raw error text.
- Validate request bodies on the server (types, lengths, legal moves via `validateMove`).
- UI follows `DESIGN.md`: dark "precision instrument" palette, Lucide icons, no emoji
  icons, no gradients, no shadows on resting cards, `tabular-nums` for numbers.
- For substantial UI work use the `impeccable` skill.
- The `ponytail` skill (full level) is on in every session, for all coding work: smallest complete
  change. This file still wins over it: OpenSpec changes, tests and the definition of done are never cut.
- The `graphify` code graph (`graphify-out/`, local) is the first stop for a structural question, before
  grep or reading whole files: `graphify callers|callees|def NAME`, `graphify importers|outline FILE`,
  `graphify query "<question>"` for how a feature spans files. Then read only the lines it points to. Do not
  use `graphify tests`: it misses `node:test` files (grep, or the graph-miss list of `callers`). Text, copy
  and spec searches stay with grep.
- Claude Code loads ponytail, builds the graph at session start and refreshes it after each turn (hooks in
  `.claude/settings.json`). Other agents: read `.agents/skills/ponytail/SKILL.md` and run
  `sh scripts/graphify-refresh.sh` at session start and after changing code (needs `uv`).
- Auth is Google OAuth, or email and password (ADR 0005; those emails are unverified, ids start with `pw_`). Secrets (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET`;
  see `.dev.vars.example`) live in `.dev.vars` (local) or Cloudflare secrets. Never commit them, never
  print them, never hard-code them.

## 7. Definition of done

- [ ] `npm run check` passes (typecheck + tests + spec validation)
- [ ] Behaviour change → delta spec in the change; `tasks.md` fully ticked
- [ ] UI change → checked in the browser at desktop and mobile width
- [ ] No unrelated reformatting or drive-by edits in the diff
- [ ] PR description filled in from `.github/pull_request_template.md`

## 8a. Owner autopilot (standing order, 2026-12-20)

The repo owner wants agents in their own sessions to work **fully on autopilot**: do not stop to ask
for permission or confirmation, do not wait for an "accept". Decide, do it, then report what was done.
This standing order covers, in owner sessions:

- Committing on `main` and pushing it once `npm run check` passes; no session branches.
- Applying D1 migrations to production (additive ones directly; for a destructive one, export the
  affected tables first), before the code that needs them reaches `main`.
- Deploying, which is just pushing to `main`: Cloudflare Workers Builds builds and deploys every push in
  about 3 minutes. Do not run `npm run deploy` or create a token for it. The result is the check run
  "Workers Builds: chess-compass" on the commit; those deployments show up as `wrangler` in the history
  and are not another person or machine.
- Writing and applying OpenSpec changes without waiting for review; open questions go in `## Notes`
  with the default the agent chose, and the work goes on with that default.
- Choosing the approach that needs no approval card (e.g. a short-lived Cloudflare API token created
  through the Cloudflare connector for a remote migration, deleted right after use) over one that would show one.

Still never: force-push, rewrite someone else's commits, delete production data without a backup,
print or commit secrets, or keep a token longer than the task needs.

## 8. Agents must not

- Deploy, run `wrangler d1 execute --remote` / `migrations apply --remote`, or touch production data
  outside an owner session (§8a); the other contributor's sessions still need the owner to ask.
- Push to `main` except as §8a allows: only a fast-forward of a branch that passes `npm run check`.
- Force-push a shared branch, or rewrite someone else's commits.
- Add a dependency without stating why in the proposal/PR.
- Edit generated OpenSpec skill files under `.agents/skills/openspec*` by hand
  (regenerate with `npx openspec update`).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

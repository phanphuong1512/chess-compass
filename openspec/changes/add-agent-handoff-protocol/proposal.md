## Why

One owner now works on the same repo from two machines, with two agents: Claude Code and Google Antigravity. The two agents share no chat history. Last round, a review found 8 code commits (onboarding, routing, cache isolation) that changed behaviour but had no OpenSpec change, so the other agent's status check showed nothing about them. The `repertoire-dag` spec also still described default-repertoire seeding that the code had changed. Nothing in the repo told an agent what the other machine had done or where it stopped.

## What Changes

- A **handoff protocol** in `AGENTS.md` §5: how an agent starts a session, how it leaves one, and what goes in a handoff note. Written once in `AGENTS.md` because both agents read it.
- `scripts/agent-status.mjs`: a read-only status report any agent or person can run. It shows branch and divergence from `origin/main`, uncommitted files, active changes with task progress and their latest `## Notes` entries, and code commits that no change describes.
- The Claude Code `SessionStart` hook also runs that report, so Claude sees the state automatically. Antigravity has no hook; it reads `AGENTS.md` and runs the script by hand.
- Handoff notes live in each change's `tasks.md` under `## Notes` (the existing rule), one dated line per session, tagged with the machine.

Out of scope: a separate chat bridge or message queue between the two agents (the repo is the channel, so nothing new to host or secure); CI enforcement of the spec rule (a later change, once the report has been used for a while); changing any product behaviour; retroactively writing changes for the existing unspecced commits (listed in the report, to be done by whoever owns that work).

## Capabilities

### New Capabilities
- `agent-handoff`: how coding agents on this repo pick up and leave work, and what a handoff note must contain.

## Impact

- New: `scripts/agent-status.mjs`, this change folder.
- Changed: `AGENTS.md` (§5 subsection), `.claude/settings.json` (one more `SessionStart` command).
- No dependency added (Node built-ins only). `package.json` is not touched, because it is a hot file and the script runs with `node` directly.
- No application code, Dexie, D1 or API change.

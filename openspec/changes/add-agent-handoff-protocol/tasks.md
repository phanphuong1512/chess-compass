## 1. Protocol

- [x] 1.1 Write the handoff protocol into `AGENTS.md` §5 (start, during, leave, conflicts)
- [x] 1.2 Define the note format and the machine tag

## 2. Tooling

- [x] 2.1 `scripts/agent-status.mjs`: git position, dirty tree, active changes with progress and last notes, unspecced code commits
- [x] 2.2 Run it from `SessionStart` in `.claude/settings.json`
- [x] 2.3 Run it once here and check its output against `git log`

## 3. Review

- [ ] 3.1 The other agent (Antigravity) reads this change and AGENTS.md §5 in its next session, runs `node scripts/agent-status.mjs`, and adds its first note under `## Notes`
- [ ] 3.2 Owner confirms the note format works in practice, then archive this change

## Notes

- 2026-12-09 claude: implemented 1–2; left 3 open for the other machine to confirm. Known gap, not fixed here: 8 unspecced onboarding/routing commits from the other machine are listed by the script; a retroactive change is still owed.

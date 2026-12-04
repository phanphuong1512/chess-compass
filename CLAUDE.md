@AGENTS.md

## Claude Code notes

- All project rules are in `AGENTS.md` above; keep this file to Claude-specific bits only.
- OpenSpec workflows are available as skills: `/openspec-explore`, `/openspec-propose`,
  `/openspec-apply-change`, `/openspec-update-change`, `/openspec-sync-specs`,
  `/openspec-archive-change`.
- `.claude/skills/*` are symlinks into `.agents/skills/` so both tools share one copy.
  To add a skill, put it in `.agents/skills/<name>/` and symlink it here.
- Personal settings go in `.claude/settings.local.json` (git-ignored), not `.claude/settings.json`.

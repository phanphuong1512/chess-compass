## Context

Both agents read `AGENTS.md` at session start. Only Claude Code runs hooks. The repo is the only thing both machines share. Chat is not shared, so anything one agent needs from the other must be in a commit, a change folder or a note.

## Decisions

- **The repo is the message channel.** Handoff = committed state + a dated note in the active change's `tasks.md`. No server, no shared chat, nothing to secure or host.
- **Machine tag in every note.** Each note starts with `claude` or `antigravity` so the owner can tell the two apart at a glance.
- **Notes are append-only, one line per session.** Format: `- YYYY-MM-DD <machine>: stopped at <task id>; next: <step>; open: <question or none>`. Append-only keeps merges trivial when both machines write in the same change.
- **Push before leaving a machine.** Unpushed work is invisible to the other agent. The protocol requires a clean `git status` and `ahead 0` before stopping, or an explicit note saying what is local-only.
- **Read-only status script, no dependencies.** It only runs `git` and reads files, so it is safe to run anywhere, and it does not add a hot-file dependency.
- **Conflicts stop, they are not resolved silently.** If spec and code disagree, or the other machine's note says a task is in progress, the agent writes a note and asks the owner (AGENTS.md §4 already says this).

## Risks

- Notes are only as good as the agent writing them. The status script makes missing work visible (unspecced commits, dirty tree, behind origin) but cannot judge note quality. Review it in the handoff.
- Two machines editing the same change at the same moment can still conflict in `tasks.md`. Mitigation: pull before starting, and keep notes to one line.

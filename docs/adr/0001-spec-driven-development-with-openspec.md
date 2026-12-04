# 0001. Spec-driven development with OpenSpec and a shared AGENTS.md

- Status: accepted
- Date: 2026-12-04

## Context

Two developers work on the repo in parallel with different coding agents
(Claude Code and Google Antigravity). Each agent loses context between sessions and
cannot see the other's chat. We need one written source of truth for (a) project rules
and (b) what the system should do, readable by both tools.

## Decision

- `AGENTS.md` is the only file holding project rules. `CLAUDE.md` imports it
  (`@AGENTS.md`); `GEMINI.md` points to it.
- OpenSpec (`@fission-ai/openspec`, dev dependency) manages behaviour specs:
  `openspec/specs/` is current truth, `openspec/changes/<id>/` holds proposals with
  `proposal.md`, `design.md`, `tasks.md` and delta specs.
- OpenSpec skills are installed once in `.agents/skills/` (read by Antigravity) and
  symlinked from `.claude/skills/` (read by Claude Code).

Chosen over GitHub Spec Kit because OpenSpec's change/delta model fits a brownfield
codebase and keeps artifacts small; both tools are supported first-class.

## Consequences

- Non-trivial work starts with a proposal the other developer can review.
- `tasks.md` is the hand-off record between agents and people.
- Upgrading OpenSpec: bump the dev dependency, then run `npx openspec update`.
- On Windows, git must have `core.symlinks=true` (or re-run
  `npx openspec init --tools claude,antigravity --scope project`) for `.claude/skills` links.

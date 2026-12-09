## ADDED Requirements

### Requirement: Agents start from the repo state
The system SHALL require each coding agent working on this repo to start a session by pulling `main` and running `node scripts/agent-status.mjs`, and to read the `## Notes` of every active change it may touch before editing.

#### Scenario: Starting on a second machine
- **WHEN** an agent starts a session on a machine other than the one that last worked on a change
- **THEN** it pulls first and reads the change's latest notes before making any edit

#### Scenario: Status shows unspecced code
- **WHEN** the status report lists code commits without an OpenSpec change
- **THEN** the agent either writes a change for them or records in its handoff note why it did not

### Requirement: Agents leave a handoff note
The system SHALL require each agent that stops work to push all of its commits and to append one line to the active change's `## Notes`, tagged with its machine (`claude` or `antigravity`), the task it stopped at, the next step and any open question.

#### Scenario: Stopping with work in progress
- **WHEN** an agent stops while a task is partly done
- **THEN** the task stays unticked and its note names the next step

#### Scenario: Nothing is local-only
- **WHEN** an agent stops
- **THEN** `git status` is clean and the branch is not ahead of its remote, or the note lists the unpushed work

### Requirement: Conflicts stop work
The system SHALL stop an agent, which writes a note and asks the owner, when the code and a spec disagree or when another machine's note shows the same task in progress.

#### Scenario: Spec and code disagree
- **WHEN** an agent finds behaviour in the code that a spec does not describe
- **THEN** it does not edit either one silently; it records the mismatch in the change's notes and asks the owner

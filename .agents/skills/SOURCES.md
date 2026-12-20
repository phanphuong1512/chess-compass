# Third-party skill sources

Vendored copies (markdown only, no scripts). Re-vendor from the pinned commit when updating;
read the diff before replacing.

| Skill | Upstream | Commit |
|---|---|---|
| better-ui | github.com/jakubkrehel/skills `skills/better-ui` | 185cb53 |
| fixing-accessibility | github.com/ibelick/skills `skills/fixing-accessibility` | aa3806d |
| fixing-motion-performance | github.com/ibelick/skills `skills/fixing-motion-performance` | aa3806d |
| ponytail, ponytail-review, ponytail-audit, ponytail-debt, ponytail-gain, ponytail-help, ponytail-task-to-pr | github.com/DietrichGebert/ponytail `skills/ponytail*` (MIT) | c018488 |
| graphify | github.com/Graphify-Labs/graphify `skills/graphify` (MIT/Apache-2.0); installs the PyPI package `graphifyy` on first run | 05849b4 |
| web-design-guidelines | github.com/vercel-labs/agent-skills `skills/web-design-guidelines` | 5a37a63 (rules sha256 d246b026…0234) |

`impeccable` is the single aesthetic-direction skill; the four above are review/fix gates only.

`ponytail` (lazy senior mode: smallest complete change) and `graphify` (codebase knowledge graph,
writes `graphify-out/`, git-ignored) never override AGENTS.md: OpenSpec, tests and the definition
of done still apply. `ponytail-task-to-pr` needs `gh pr` and GraphQL, which cloud sessions refuse;
it only runs when called by name.

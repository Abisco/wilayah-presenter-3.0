# Flow-Tester Subagent

Tracks [#198](https://github.com/Abisco/wilayah-presenter-3.0/issues/198), part
of [#172](https://github.com/Abisco/wilayah-presenter-3.0/issues/172).

## Goal

An agent that changed UI hands a short brief to a `flow-tester` subagent. The
subagent picks the matching flows from the QA catalogue, runs them, and returns
a report of about 30 lines that the agent can paste into its PR.

## Atom (one PR from `main`)

- `.claude/agents/flow-tester.md`: the subagent. Tools are `Bash` and `Read`.
- `docs/qa/README.md`: a table that maps app paths to flows, and a test that
  fails when a listed path or flow no longer exists.
- `docs/agent-coding-practices.md` and `AGENTS.md`: when to run it and how to
  cite its report.

## Validation

`pnpm verify`. Run the subagent against `main` after the auto-fit stack
(#211 to #215), and once against an uncommitted change that breaks text fit.
No app source change and no help-menu change.

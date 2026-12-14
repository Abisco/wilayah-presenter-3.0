# QA Flow Catalogue

Tracks [#197](https://github.com/Abisco/wilayah-presenter-3.0/issues/197), part
of [#172](https://github.com/Abisco/wilayah-presenter-3.0/issues/172).

## Goal

Agent-browser runs are the main evidence for UI work. Replace one-off scripts
and memory with a catalogue of user flows that an agent can run on Linux or
macOS and that reports pass or fail per step.

## Atom (one PR from `main`)

- `docs/qa/flows/`: one document per flow. Dual monitor and long-text fit are
  complete and scripted. Six more are stubs with intent and open questions.
- `scripts/qa/`: dev-server start and stop, an agent-browser wrapper, a flow
  runner, and an output-fit check that prints JSON.
- Delete `mock-run:phase1`, `mock-run:phase3` and `mock-run:mobile` (#190).
  They default to a macOS Chrome path and fail against current `main` on Linux.

## Validation

`pnpm verify`, unit tests for the runner, fit check and server plan, and a real
run of both flows on Linux. No UI change and no help-menu change.

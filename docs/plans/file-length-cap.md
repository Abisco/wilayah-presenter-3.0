# File length cap

Status: implemented for #194, part of #172. Date: 2026-12-14.

## Goal

`pnpm verify` fails when a `.ts` or `.tsx` source file grows past 500 lines,
not counting blank lines and comments. `presenter-app.tsx` reached 4,478 lines
because no check stopped it.

## Non-goals

This plan splits no oversized file and does not cap `.js` or `.mjs` scripts.

## Inputs needed from user

None.

## Work atom

One PR from `main`, about 7 files and under 250 changed lines. It adds
`eslint-file-length.config.js` with the cap and the per-file limits for the 18
files already over it, one import in `eslint.config.js`, a test that lints
synthetic and real files against those limits, and the "File and module size"
rule in `docs/agent-coding-practices.md`, which records the decision.

## Success criteria

- `pnpm verify` passes.
- A throwaway 501-line file fails `pnpm lint`, shown in the PR body.
- The test fails when a listed file changes size and its entry does not.

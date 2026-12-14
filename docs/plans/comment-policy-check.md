# Comment Policy and Comment-Ratio Check

Tracks [#196](https://github.com/Abisco/wilayah-presenter-3.0/issues/196), part
of [#172](https://github.com/Abisco/wilayah-presenter-3.0/issues/172).

## Goal

Agents write the code and the maintainer reads it rarely. Comments explain why,
never what, and `pnpm verify` fails a file with an unusually high share of
comment lines.

## Atom (one PR from `main`)

- Policy under "Comments" in `docs/agent-coding-practices.md`.
- `scripts/comment-ratio.ts` counts comment and code lines with the TypeScript
  parser. `scripts/check-comment-ratio.ts` runs it over tracked and untracked
  JS/TS files as `pnpm comments:check`, wired into `pnpm verify`.
- Limits come from measurement: no checked file has more than 3 comment lines,
  and the highest share is 7.7% (one line in `apps/web/src/vite-env.d.ts`). No
  file fails, so no allowlist ships.

## Validation

`pnpm verify`, unit tests in `scripts/comment-ratio.test.ts`, and a throwaway
comment-heavy file that fails the check. No UI change and no help-menu change.

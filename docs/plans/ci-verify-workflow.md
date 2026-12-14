# CI: `pnpm verify` On Every Pull Request

Implements #193, the first half of decision #173.

## Goal

Every pull request shows a pass/fail `pnpm verify` check, so "run `pnpm verify`
before a PR is ready" stops being honour-system only.

## Scope

- One workflow, `.github/workflows/verify.yml`, with one job `pnpm verify`.
- Triggers on every pull request and on pushes to `main`.
- Caches the pnpm store and TypeScript incremental build output.
- Records the decision in `docs/agent-coding-practices.md`.

## Not In Scope

- `mock-run:display-stability` as a CI check. #173 also requires it; it lands
  in its own ticket.
- Branch protection. The maintainer turns it on in GitHub settings.

## Validation

- `pnpm verify` passes locally.
- The workflow runs green on this PR.

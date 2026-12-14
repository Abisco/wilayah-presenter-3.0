# Lint: Import Boundaries Between UI, Hooks, Services And Packages

Implements #195, part of #172.

## Goal

`pnpm lint` fails when a layer imports one it should not, so the separation of
components, hooks, services, `lib` and packages is enforced mechanically.

## Scope

- `eslint-import-boundaries.config.js`: one `@typescript-eslint/no-restricted-imports`
  block per layer, imported by `eslint.config.js`.
- Fix the barrel imports that cross layers today; allowlist the rest.
- `eslint-import-boundaries.config.test.ts`: one case per layer message, and a
  failure for any allowlist entry that no longer breaks its rule.
- Document the layers in `docs/agent-coding-practices.md`.

## Not In Scope

- Moving the corpus repository setup out of `use-phase-one-content-library.ts`.
  It stays on the allowlist until a follow-up moves it into presenter services.
- Test files, `apps/web/scripts`, `apps/desktop` and `functions`.

## Validation

- `pnpm verify` passes.
- A deliberate component import of `@wilayah/data/browser` fails lint with the
  message that names the allowed layer.

# Phase 8 Tauri Shell Spike

## Phase

Name: Phase 8 Tauri Shell Spike

Status: spike plan

Owner: Codex

Date: 2026-06-21

## Goal

Create the smallest useful Tauri v2 desktop shell around the existing web
presenter so desktop feasibility can move in parallel without pulling the full
desktop/offline phase forward. The shell should prove that the monorepo can host
an `apps/desktop` package, start the existing web app in Tauri development mode,
and build from the web app's production output when a Rust toolchain is present.

## Non-Goals

- no offline cache directory or sync queue
- no updater or release-channel process
- no macOS or Windows installer polish
- no workspace, auth, or cloud-save behavior
- no direct Tauri API calls from web UI components
- no filesystem-backed presenter data adapter
- no controller/output/presenter multi-window product workflow beyond the
  initial main window shell

## Inputs Needed From User

- Rust/Cargo toolchain on machines that run or bundle the desktop app
- future app icon assets before distribution-grade builds
- later decision on whether the first real desktop release is guest-local only
  or workspace-aware

## Success Criteria

- `apps/desktop` exists as a pnpm workspace package.
- Desktop scripts are opt-in and do not make `pnpm verify` require Rust.
- Tauri configuration wraps the existing `@wilayah/web` Vite app.
- The scaffold keeps core product behavior in the web app.
- The spike documents which Phase 8 items remain deferred.

## Work Atoms

This spike is a small two-commit stack:

1. Plan only.
2. Tauri shell scaffold and scripts.

## Architecture Decisions

- Decision: add Tauri as `apps/desktop` instead of moving the web app under
  Tauri.
- Why: Wilayah Presenter's architecture already names `apps/web` as the product
  surface and `apps/desktop` as a future wrapper.
- Tradeoff: desktop commands become opt-in package scripts instead of part of
  the normal monorepo build.
- Consequence: web UI code must keep using package/app service adapters and must
  not import Tauri APIs directly.
- Revisit trigger: when Phase 8 starts real offline filesystem storage,
  multi-window routing, or updater work.

- Decision: keep the desktop package out of root `pnpm verify`.
- Why: contributors should still be able to verify web/product changes without a
  Rust desktop toolchain.
- Tradeoff: desktop build health needs its own explicit command.
- Consequence: PRs that touch `apps/desktop` must run the desktop command and
  document any local toolchain blockers.
- Revisit trigger: once desktop distribution becomes a required release target.

## Stack Plan

Use a small stack from the current branch:

```text
current branch
  codex/tauri-shell-spike
```

## PR Size Budget

Target:

- files changed: under 10
- changed lines: under 500
- screenshot evidence needed: no, unless the spike changes visible web UI

This is expected to fit in one implementation PR after the plan commit.

### Atom 1

Goal: check in this plan.

Parent branch: current branch

Files likely touched:

- `docs/plans/phase-8-tauri-shell-spike.md`
- `docs/plans/README.md`

Tests: documentation formatting only.

Validation: `pnpm exec prettier --check docs/plans/phase-8-tauri-shell-spike.md`

Provider/user setup: none.

Review risks: accidentally implying full Phase 8 is starting.

### Atom 2

Goal: scaffold a minimal Tauri v2 shell for the existing web app.

Parent branch: Atom 1

Files likely touched:

- `apps/desktop/package.json`
- `apps/desktop/src-tauri/**`
- `package.json`
- `pnpm-lock.yaml`

Tests: no product tests expected; this is tooling/config.

Validation:

- `pnpm verify`
- `pnpm desktop:info`
- `pnpm desktop:build` when Rust/Cargo is available

Provider/user setup: Rust/Cargo required for native Tauri commands.

Review risks:

- root verification accidentally starts requiring Rust
- web UI accidentally imports Tauri APIs
- scaffold grows into offline/sync/updater scope

## Test Plan

Unit: none for this tooling-only spike.

Integration: `pnpm verify`.

Browser: not required unless visible web UI changes.

Visual: not required unless visible web UI changes.

PR body screenshot evidence: not required for this scaffold.

Manual: run `pnpm desktop:info`; run `pnpm desktop:dev` or
`pnpm desktop:build` on a machine with Rust/Cargo.

## Design Checklist

- no visible web UI change
- live output behavior remains web-owned
- no loading screen is introduced on the output route
- no product behavior depends on Tauri APIs

## Rollback Plan

Remove `apps/desktop`, the root desktop scripts, and the Tauri dependency
lockfile entries. The web app continues to build and run independently.

## Open Questions

- Should the first distribution-grade desktop release be guest-local only, or
  wait for workspace-aware sync after Phase 7?
- Which app icon and bundle identifier should be used for signed macOS and
  Windows builds?

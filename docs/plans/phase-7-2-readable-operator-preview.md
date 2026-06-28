# Phase 7.2 Readable Operator Preview

## Goal

Make the operator preview easier to read on desktop without changing the live
output renderer.

## Product Decisions

- Add a preview-only mode switch between exact output framing and a readable
  crop.
- Default the desktop operator surface to readable preview for new local
  sessions, while keeping narrow controller layouts exact by default.
- Persist the preference in browser storage only. It must not affect presenter
  session state, saved display settings, output windows, or follow-room
  snapshots.
- Keep the exact renderer available one click away so operators can still check
  full-frame composition.

## Scope

- Operator preview viewport controls.
- Output preview frame scaling/cropping behavior.
- Help copy for the new preview mode.
- Focused renderer tests and UI screenshot validation.

## Non-Goals

- Changing output font sizes.
- Changing display templates, text-fit rules, or output route rendering.
- Syncing preview mode to remote followers or audience output.

## Verification

- Focused presenter renderer tests cover exact and readable preview modes.
- Desktop and narrow screenshots show the preview control and readable crop.
- `pnpm verify` passes before merge.

# Phase 5.1: Preview Strip Click Fix

Status: in progress
Owner scope: personal open-source project
Last updated: 2026-06-26

## Goal

Restore direct slide selection from the presenter preview strip. Operators should
be able to click or tap a preview tile to make that item live while preserving
horizontal drag scrolling for the strip.

## Non-Goals

- Redesigning the preview strip.
- Changing Browse Mode or Playlist Mode navigation rules.
- Introducing new presenter state contracts.
- Adding new browser-test infrastructure.

## Inputs Needed From User

None for this mechanical bug fix.

## Success Criteria

- Clicking a non-current preview tile changes the current/live slide.
- Horizontal drag scrolling still suppresses accidental tile activation.
- Existing presenter tests continue to pass.
- Desktop and narrow screenshots show no visible layout regression.

## Work Atoms

### Atom 1

Goal: Fix preview-strip tile clicks without changing presenter navigation scope.

Parent branch: current branch.

Files likely touched:

- `apps/web/src/areas/presenter/presenter-app.tsx`
- `docs/plans/phase-5-1-preview-strip-click-fix.md`

Tests:

- Existing presenter preview/state tests.

Validation:

- Browser click reproduction before and after the fix.
- Desktop and narrow screenshot capture.

Provider/user setup:

- None.

Review risks:

- Pointer handling must keep drag-to-scroll behavior while restoring click
  targeting.

## Architecture Decisions

No new architecture, provider, naming, tooling, or design-system decisions. The
fix keeps the existing component-owned pointer handling and only narrows pointer
capture to actual drag gestures.

## Stack Plan

Single atom on the current branch. No stack changes.

## PR Size Budget

Target:

- files changed: 2
- changed lines: under 100
- screenshot evidence needed: desktop and narrow operator viewport

## Test Plan

Unit: run focused presenter tests that cover state and preview-strip data.

Integration: not applicable; no data boundary changes.

Browser: reproduce click failure before the fix, then verify click selection
passes after the fix.

Visual: capture desktop and narrow operator screenshots after the fix.

PR body screenshot evidence: include durable screenshots if this becomes a PR.

Manual: confirm a drag gesture scrolls the preview strip without activating a
tile.

## Design Checklist

- operator can identify the live output first
- primary action is obvious
- no unnecessary panels
- default path feels simple for non-technical volunteers
- power-user controls are progressively disclosed
- visual controls or icons replace text-heavy settings where useful
- lower-third readable over busy video
- long text has a safe behavior
- no text overlap

## Rollback Plan

Revert the pointer-capture change in `PresenterPreviewStrip`.

## Open Questions

None.

# Phase 4.8: Mobile Output Follow Mode

Status: in progress
Owner scope: personal open-source project
Date: 2026-06-26

## Goal

Make the `/output` route usable on phone browsers when a viewer is following
along from the same live output page. Phone-sized output should reduce the
rendered text scale and allow vertical scrolling so long Arabic and translation
content is not silently clipped by mobile browser chrome.

## Non-Goals

- Build the full remote follow-room experience.
- Change the desktop/projector output contract.
- Redesign output looks or display settings.
- Add provider, backend, or AI integration.

## Success Criteria

- Phone-sized `/output` can scroll vertically.
- Mobile output text is downscaled consistently without changing operator font
  settings.
- Desktop output remains a fixed full-window live canvas.
- Existing output-frame render tests still cover every look.
- A narrow output screenshot shows no silent clipping in the first viewport.

## Work Atoms

### Atom 1

Goal: Add mobile-only scaled scroll behavior to the live output route.

Parent branch: current worktree HEAD

Files likely touched:

- `docs/plans/phase-4-8-mobile-output-follow-mode.md`
- `apps/web/src/areas/presenter/presenter-output.tsx`
- `apps/web/src/areas/presenter/presenter-output.test.tsx`
- `apps/web/src/areas/presenter/components/output-frame.tsx`
- `apps/web/src/areas/presenter/components/output-frame.test.tsx`

Tests:

- focused presenter output tests
- focused output frame tests

Validation:

- narrow `/output` screenshot
- landscape `/output` screenshot if browser tooling is available

Provider/user setup: none

Review risks:

- CSS transform scaling would make scroll metrics harder to reason about, so the
  implementation should prefer a font-scale variable plus scroll-safe layout
  classes.

## Architecture Decisions

- Decision: Phone-sized `/output` uses the existing output renderer with a
  mobile-only font scale variable and scroll-safe layout overrides.
- Why: This preserves renderer parity with desktop output while making phone
  following usable immediately.
- Tradeoff: Mobile output is not a separate reader-optimized experience yet; it
  still inherits the current output look and display settings.
- Consequence: Future remote follow-room work can reuse or replace this mobile
  shell without changing presenter frame construction.
- Revisit trigger: If phone following needs independent typography, progress
  indicators, room controls, or per-viewer display preferences.

## Test Plan

Unit: render assertions for mobile output shell and output frame font-scale
behavior.

Integration: not required for this narrow route shell fix.

Browser: validate `/output` at phone portrait and landscape sizes.

Visual: capture screenshots and check that the page scrolls instead of clipping
long text.

Manual: open `/output` in a narrow viewport with full output selected and scroll
through the content.

## Rollback Plan

Remove the mobile output prop/classes from `PresenterOutput` and `OutputFrame`.
Desktop output behavior should remain unchanged.

## Open Questions

- The exact mobile font scale may need tuning after real-device review.

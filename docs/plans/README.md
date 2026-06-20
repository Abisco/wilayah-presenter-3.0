# Phase Plans

Every phase must have a checked-in plan before implementation starts.

## Current Plans

- `phase-0-foundation.md`: implemented in PR 1.
- `phase-1-current-parity-draft.md`: draft scope for rebuilding current
  Wilayah Presenter parity.

## Required Flow

1. Draft the phase plan in this folder.
2. Review it against `docs/master-plan.md`.
3. List what the user must provide before work starts.
4. Break the phase into reviewable PR atoms.
5. Include testing, browser validation, and documentation updates in the plan.
6. Commit the plan before implementation begins.

## PR Size Rule

Aim for PRs that are reviewable in one sitting. A useful default budget is
roughly 10 files or 500 changed lines. Larger PRs need an explicit reason in
the phase plan and should be split into a stack when possible.

## Screenshot Rule

UI-affecting PRs must capture screenshots before review. Include desktop,
narrow, and changed live-output layouts. If screenshots expose clipping,
overlap, horizontal overflow, or visual clutter, fix those issues before asking
the user to review.

Conversation decisions are useful, but committed plans are the source of truth.

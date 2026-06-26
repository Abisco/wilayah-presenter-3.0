# Phase 7.1 Guided Background Asset Setup

## Goal

Make background asset setup easier for non-technical admins by replacing raw
rule IDs and tuning fields with guided choices, internal search, and suggested
recommendation mappings.

## Problem

The current maintainer flow assumes the admin knows:

- which internal work, tag, source, and content-kind IDs are valid
- how recommendation rule priority affects matching
- which readability and overlay fields are safe defaults
- which approved asset should be mapped to a context

That is too much operational knowledge for routine content administration.

## Scope

- Add internal search/filtering for approved background assets in the
  recommendation flow.
- Suggest common recommendation rules from the selected asset's tags and title.
- Show plain-language context labels before raw IDs.
- Keep manual rule entry available for edge cases.
- Move lower-frequency readability/storage controls into an advanced area.
- Keep the persistence model unchanged.

## PR Sizing Note

This pass may exceed the usual 500-line review target because the background
asset intake and recommendation forms currently live inside one maintainer
console component. The review theme is still one workflow: guided background
asset setup. Extracting the forms into smaller files is intentionally left for a
follow-up cleanup so this PR does not mix UX behavior changes with component
movement.

## Out Of Scope

- External web image search.
- AI-generated or AI-selected background images.
- Direct provider calls from UI components.
- Automatic approval of new assets.
- New database tables or migrations.

## Decision

The first simplification pass uses local, approved asset metadata to guide admins
instead of integrating an external image search provider.

## Why

Wilayah Presenter backgrounds affect public religious presentation quality and
readability. Internal search over reviewed assets improves the default workflow
without creating new licensing, provenance, cost, or moderation risk.

## Tradeoff

Admins still need to bring new image candidates through the existing reviewed
asset intake path before those images can be recommended.

## Consequence

Future external search should be implemented as a provider adapter that returns
candidate metadata for review, not as a direct UI call or a shortcut around
moderation.

## Revisit Trigger

Revisit this when the project has a written policy for allowed image providers,
licenses, attribution requirements, and whether generated images are acceptable
for public output.

## Implementation Plan

1. Add rule-suggestion helpers that convert an approved asset into clear rule
   candidates.
2. Update the recommendation form so admins can search approved assets and apply
   suggested mappings before using manual rule controls.
3. Fold advanced metadata fields behind a compact advanced section in the asset
   intake form.
4. Add tests for suggestion behavior and visible maintainer UI copy.
5. Run focused tests, then `pnpm verify` if the focused checks are clean.

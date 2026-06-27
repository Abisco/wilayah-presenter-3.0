# Phase 7.2: Intent-Based Text Fit

## Goal

Replace the default text-fit controls with an operator-friendly model based on
how much of the output text region should be used, plus a simple source versus
translation balance when both language groups are visible.

## Scope

- Add display settings for text amount and source/translation balance.
- Make autosizing use the new intent controls while keeping a readable floor.
- Simplify the Text fit UI so the default path has only Auto, Text amount, and
  conditional Balance controls.
- Keep manual Arabic and translation font sizes as the fixed-size fallback.
- Preserve existing saved sessions by parsing old text-fit settings safely.
- Add tests for defaults, persistence, UI visibility, and fit behavior.

## Decisions

- Decision: expose `Text amount` as the primary control.
- Why: operators think in output feel, not pixel sizes.
- Tradeoff: the underlying fit algorithm has to translate intent into actual
  layer scales.
- Consequence: manual font sizes should no longer be the normal path.
- Revisit trigger: if live operators need per-layer precision more often than
  broad fit intent.

- Decision: expose one `Balance` slider only when source and readable text are
  both visible.
- Why: one slider cannot produce invalid totals, and hiding it in one-language
  modes avoids dead controls.
- Tradeoff: operators cannot independently set both percentages.
- Consequence: translation share is derived from the source share.
- Revisit trigger: if future layouts need more than two text groups.

- Decision: treat the balance as a preference, not a hard allocation.
- Why: short source text should not waste space that a long translation needs.
- Tradeoff: the exact rendered result may differ from the displayed percentage
  when one group is much lighter.
- Consequence: tests should verify directional behavior rather than exact visual
  geometry.
- Revisit trigger: if operators find the displayed percentage misleading.

## Test Plan

- Presenter state defaults include text amount and balance values.
- Persistence restores valid values and clamps invalid values.
- Autosizing grows when text amount increases and shifts scale when balance
  changes.
- One-language output ignores the balance preference and gives the visible text
  group the available fit budget.
- Text-fit controls show only Auto, Text amount, and conditional Balance in the
  default path.
- Fixed-size fallback reveals the manual font size controls.

## Verification

- Run focused presenter and persistence tests.
- Run typecheck for changed TypeScript contracts.
- Run `pnpm verify` before the PR is ready.

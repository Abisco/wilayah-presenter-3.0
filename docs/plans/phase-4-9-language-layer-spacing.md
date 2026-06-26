---
title: "feat: Add language layer spacing"
type: feat
date: 2026-06-26
---

# Phase 4.9: Language Layer Spacing

## Summary

Add a focused display control for increasing the gap between Arabic/source text
and English/readable text. This is a child PR on top of Phase 4.8 layer
placement, because camera-safe placement makes the source/readable separation
more visually important.

---

## Problem Frame

Layer placement lets operators move Arabic, English, or both away from a camera
or PiP corner. When both layers are visible, the existing uniform line gap can
feel too tight, especially in full-screen layouts where the two language blocks
now share a constrained lane.

This should not become another output layout variant. The gap is a display
setting that affects the relationship between semantic text layers inside the
selected layout.

---

## Requirements

- R1. The operator can choose normal or wider spacing between Arabic/source and
  English/readable text.
- R2. The spacing choice is saved with presenter display settings and restored
  from persisted sessions.
- R3. Wider spacing only applies when both source and readable layers are
  visible; translation-only or Arabic-only output should not gain stray margin.
- R4. The renderer must keep text deterministic and avoid silent clipping or
  overlap.
- R5. The change remains a child PR of `codex/layer-placement-safe-areas`.

---

## Key Technical Decisions

- **Decision:** Add a saved `languageLayerGap` display setting with `normal`
  and `wide` values.
- **Why:** This matches the existing Display-panel pattern for session-level
  output adjustments and keeps placement, spacing, colors, and text fit in the
  same operator surface.
- **Tradeoff:** A setting is slightly more UI than a hard-coded gap increase.
- **Consequence:** Future per-template spacing can map onto the same renderer
  concept instead of adding more output looks.
- **Revisit trigger:** If operators need exact spacing per template or per
  content type, promote the setting into template layer spacing fields.

---

## Scope Boundaries

### In Scope

- Add display state, persistence, and tests for language layer gap.
- Add a compact Display-panel control for normal/wide language spacing.
- Apply wider spacing between the first readable line and the preceding Arabic
  source block.
- Capture desktop and narrow screenshots for the Display panel and output.

### Outside This Phase

- Freeform drag spacing.
- Per-template spacing editors.
- Changing font-size behavior beyond what is needed to keep output bounded.
- Changing source text, translations, citations, or moderation.

---

## Implementation Units

### U1. Display State And Persistence

- **Goal:** Store and restore the language layer gap setting.
- **Requirements:** R1, R2.
- **Files:** `apps/web/src/areas/presenter/services/presenter-state.ts`,
  `apps/web/src/areas/presenter/services/presenter-persistence.ts`,
  corresponding tests.
- **Approach:** Add a narrow string union with a compatibility fallback to
  `normal`.
- **Test scenarios:** Valid values round-trip; invalid values fall back to
  `normal`; display updates preserve other defaults.

### U2. Renderer Gap Behavior

- **Goal:** Apply wider spacing only between Arabic/source and the first
  readable text layer.
- **Requirements:** R3, R4.
- **Files:** `apps/web/src/areas/presenter/components/output-frame.tsx`,
  `apps/web/src/areas/presenter/components/output-frame.test.tsx`.
- **Approach:** Add margin to the first readable line after source lines when
  `languageLayerGap` is `wide`. Keep the existing grid gap for other line
  relationships.
- **Test scenarios:** Wide gap adds a deterministic style when both source and
  readable lines are visible; no extra margin appears when Arabic or
  translation is hidden.

### U3. Operator Control And Evidence

- **Goal:** Expose the spacing setting as a compact Display control.
- **Requirements:** R1, R2, R5.
- **Files:** `apps/web/src/areas/presenter/presenter-app.tsx`,
  `docs/plans/README.md`.
- **Approach:** Add layout-style `Normal` and `Wide` option buttons near the
  placement controls, then validate with desktop and narrow screenshots.
- **Test scenarios:** Browser smoke verifies the control state and output
  spacing after selecting `Wide`.

---

## Verification

- Run focused presenter state, persistence, and output-frame tests.
- Run `corepack pnpm verify`.
- Capture desktop and narrow screenshots showing the `Wide` spacing control and
  visible output gap.

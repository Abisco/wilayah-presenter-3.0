---
title: "feat: Add layer placement safe areas"
type: feat
date: 2026-06-26
---

# Phase 4.8: Layer Placement And Camera-Safe Areas

## Summary

Add per-layer placement controls so operators can move selected text layers
away from camera or PiP overlays without multiplying output layouts.

---

## Problem Frame

Operators sometimes need only one text layer to move. A real marshiya slide
kept the title centered while moving the English text left to leave space for a
speaker PiP in the lower right. Modeling that need as new output looks would
create `current layouts x alignments` combinations and make template variants
harder to maintain.

---

## Requirements

### Layer Placement

- R1. Translation, primary/readable text, source/Arabic text, transliteration,
  instruction, chorus, announcement, and metadata layers can each carry
  placement intent without changing the selected output look.
- R2. Layer placement supports at least automatic, left, center, and right text
  alignment.
- R3. Layer placement supports camera-safe readable zones for common PiP
  positions, starting with no camera, lower-right camera, and lower-left camera.
- R4. Existing templates and saved display settings keep rendering with current
  defaults when no layer placement is set.

### Layout Boundaries

- R5. `full`, `lower-third`, `transparent-key`, and `alert-banner` remain real
  output looks because they define distinct canvas or broadcast behavior.
- R6. `presenter-left` and `lower-third-left` remain accepted for parity, but
  new alignment needs should be expressed through layer placement rather than
  new left/right output looks.
- R7. Live output must not silently clip text, overlap visible layers, or show
  operator-only camera guides.

### Operator Experience

- R8. The Display controls expose compact layout-style choices for which text
  layers move (`English`, `Arabic`, or `Both`) and which camera-safe corner to
  keep clear, without forcing manual slide editing.
- R9. The operator preview and live output render the same selected placement,
  except any placement guide is preview-only.

---

## Key Technical Decisions

- **Keep output looks coarse:** Output looks answer what surface is being
  rendered, while layer placement answers where semantic text layers sit inside
  that surface. This avoids layout explosion and keeps template variants
  reviewable.
- **Extend template layer styles first:** `TextLayerTemplateStyle` already owns
  color, background, scale, and visibility. Adding alignment and placement there
  keeps the behavior reusable by built-in templates, saved templates, and future
  backend records.
- **Use scoped display overrides for the first operator control:** The first UI
  should offer camera-safe placement buttons for English/readable text,
  Arabic/source text, or both. That proves the workflow before exposing full
  per-layer custom editing.
- **Treat old left layouts as compatibility presets:** Do not remove
  `presenter-left` or `lower-third-left` in this phase. They can later resolve
  internally to base layouts plus placement presets after saved-content
  compatibility is designed.

---

## Scope Boundaries

### In Scope

- Add domain types for layer alignment and placement zone.
- Render layer alignment and camera-safe max-width behavior in the output
  frame.
- Add display settings and persistence for text placement scope and camera-safe
  placement zone.
- Add operator Display controls that look like the layout picker instead of a
  dropdown.
- Add unit tests for defaults, persistence, output markup, and old layout
  compatibility.

### Deferred to Follow-Up Work

- Drag-and-drop or freeform manual text box placement.
- A full saved-template editor for every layer's placement.
- Preview-only camera guide overlays.

### Outside This Phase

- Adding PiP video to Wilayah Presenter.
- Building an OBS or PowerPoint replacement.
- Changing religious text content, translations, citations, or moderation.

---

## High-Level Technical Design

```mermaid
flowchart TB
  A["Operator chooses output look"] --> B["Renderer selects template variant"]
  C["Operator chooses text scope and safe corner"] --> D["Display override"]
  B --> E["Layer style resolution"]
  D --> E
  E --> F["OutputFrame layer classes and inline styles"]
  F --> G["Preview route"]
  F --> H["Live output route"]
```

The selected output look still controls canvas geometry. Template layer styles
and display overrides control per-layer alignment and safe width inside that
geometry.

---

## Implementation Units

### U1. Domain Placement Contract

- **Goal:** Add typed layer alignment and placement zone fields to display
  template layer styles.
- **Requirements:** R1, R2, R3, R4.
- **Dependencies:** none.
- **Files:** `packages/domain/src/presentation-templates.ts`,
  `packages/domain/src/presentation-templates.test.ts`,
  `packages/domain/src/presentation-template-presets.ts`.
- **Approach:** Extend `TextLayerTemplateStyle` with alignment and placement
  vocabulary. Keep all fields optional so existing presets and saved records
  behave the same.
- **Patterns to follow:** Existing optional layer style fields in
  `packages/domain/src/presentation-templates.ts`.
- **Test scenarios:** A template variant can include a translation layer with a
  left alignment and lower-right camera-safe zone; resolving a template without
  placement fields preserves current defaults.
- **Verification:** Domain tests pass and built-in template generation remains
  valid for all output looks.

### U2. Renderer Placement Behavior

- **Goal:** Apply resolved layer placement to the output frame without changing
  output look identity.
- **Requirements:** R1, R2, R3, R4, R7, R9.
- **Dependencies:** U1.
- **Files:** `apps/web/src/areas/presenter/components/output-frame.tsx`,
  `apps/web/src/areas/presenter/components/output-frame.test.tsx`.
- **Approach:** Resolve each rendered line's layer placement from template style
  plus display overrides, then apply alignment, justification, and max-width
  styles at the paragraph level. Keep defaults equivalent to the current
  centered/full-width rendering.
- **Patterns to follow:** Existing `createFontSizeStyle` and layer color
  override helpers in `output-frame.tsx`.
- **Test scenarios:** Full output can render a centered Arabic/source line and a
  left-aligned translation with right-side camera-safe width; scoped display
  overrides can move English/readable text, Arabic/source text, or both; old
  `presenter-left` and `lower-third-left` still render their layout markers.
- **Verification:** Output frame tests prove placement attributes/styles are
  deterministic and no loading markup appears.

### U3. Operator Display Placement Controls

- **Goal:** Add compact Display controls for scoped camera-safe text placement.
- **Requirements:** R3, R8, R9.
- **Dependencies:** U2.
- **Files:** `apps/web/src/areas/presenter/services/presenter-state.ts`,
  `apps/web/src/areas/presenter/services/presenter-persistence.ts`,
  `apps/web/src/areas/presenter/services/presenter-state.test.ts`,
  `apps/web/src/areas/presenter/services/presenter-persistence.test.ts`,
  `apps/web/src/areas/presenter/presenter-app.tsx`.
- **Approach:** Store display-level text placement scope and placement-zone
  settings with defaults that preserve current output. Expose them near layout
  controls as button groups that match the layout picker, and show only the
  four distinct output looks in the primary layout picker.
- **Patterns to follow:** Existing `PresenterDisplaySettings` update,
  persistence, and Display panel controls.
- **Test scenarios:** Updating display settings can set placement scope and
  zone; persisted sessions round-trip valid values, migrate the legacy readable
  placement key, and fall back for unknown values.
- **Verification:** Presenter state and persistence tests pass, and the Display
  panel remains compact.

### U4. Plan And Documentation Updates

- **Goal:** Keep future layout work aligned with the new axis split.
- **Requirements:** R5, R6.
- **Dependencies:** U1, U2, U3.
- **Files:** `docs/plans/README.md`, `docs/renderer-contract.md`,
  `docs/architecture.md`.
- **Approach:** Document that alignment and camera-safe placement are layer
  concerns, not new output-look families.
- **Patterns to follow:** Existing Phase 4 template language in
  `docs/architecture.md` and renderer safety language in
  `docs/renderer-contract.md`.
- **Test scenarios:** Test expectation: none -- documentation-only updates.
- **Verification:** The docs describe how old left layouts remain compatible
  while new placement needs avoid output-look multiplication.

---

## Risks And Dependencies

- Saved display settings may contain older shapes. The parser must treat missing
  placement fields as defaults.
- Text placement could make narrow viewports look worse if width caps are too
  aggressive. Browser screenshots should cover desktop and narrow preview
  widths.
- Layer placement should not become a manual slide editor. Keep the first UI to
  camera-safe readable presets.

---

## Validation

- Run focused unit tests for domain templates, presenter state, persistence, and
  output frame rendering.
- Run `pnpm verify` before considering the branch ready.
- Capture desktop and narrow screenshots for the live-output preview if browser
  tooling is available.

# Roadmap Amendments: Programs, Recitations, Display Controls

Status: planned
Owner scope: personal open-source project
Last updated: 2026-06-22

## Goal

Capture the product and architecture decisions that came out of the Phase 5
deck-builder discussion before implementation continues. These decisions affect
future data shape, display-template records, recitation builder UX, mobile
validation, and reusable UI primitives.

This is a planning update, not an implementation phase. The immediate UI
priority remains `docs/plans/phase-5-1-operator-tools-rework.md`.

## Decisions Captured

### Program Model

Use `Program` as the domain model name for a planned majlis/service container.
The UI can say Event, Majlis, Program, or the workspace-preferred label later,
but the product domain should avoid `Event` because that word is already
overloaded by analytics, audit events, and calendar events.

A Program can represent examples like `Ladies Majlis June 22nd`. It should hold
named sections such as Announcements, Marsiyas, Nohas, Quran, Lecture Notes, or
Du'a/Ziyarat. A section can behave like a playlist-like list of entries, but it
is not identical to the live playlist. The live playlist remains the active
presentation queue; a Program is preparation and organization.

Program UI/UX needs deliberate location awareness. Operators should be able to
see where they are in a hierarchy such as `Ladies Program June 22nd / Nohas /
Yeh Mera Dil`, switch between Programs without losing confidence, and add an
item to a different Program section without accidentally changing the live
playlist. This likely needs breadcrumbs, a Program switcher, and an explicit
`Add to Program` flow that chooses the target Program and section.

Phase timing:

- Phase 6 may add backend-compatible placeholders if playlist/cloud-save schema
  work would otherwise block future Programs.
- Phase 7 should implement workspace Programs with named sections, ownership,
  sharing, and role-aware editing.
- Phase 10 contextual suggestions may use Program date, location, section type,
  and tags to suggest timely content.

### Display Line Spacing

Display templates need line spacing controls. Do not call these Arabic and
English in the model. Use layer names such as original/source, translation,
transliteration, chorus, instruction, and metadata because recitations may use
Urdu, Farsi, Gujarati, English, Arabic, or other languages.

The display-template layer style should support a `lineHeight` style value. The
operator UI can expose this as compact stepper/preset controls instead of a
large slider. Auto-resize must account for line height because increased line
spacing can overflow a lower-third or alert box even when font size is safe.

### Recitation Builder Learnings

The external slide-maker prototype validated several useful noha/marshiya
workflow ideas:

- separate input for top/original text and bottom/translation text
- paired-line mode when original and translation should advance together
- max lines per slide
- line-count mismatch warnings
- swap original and translation sides
- background/style selection
- slide preview with previous/next
- eventual export to PPTX or images for mosques that still share decks

Wilayah Presenter should borrow the workflow lessons but not become a slide
design clone. Direct manipulation can wait until automatic slide grouping,
display templates, and preview output fail real mosque use. The likely near-term
control is `Max lines per slide`, plus grouping options like keep chorus
together, start numbered verses on a new slide, and allow multiple verses per
slide.

### Custom Dropdown Primitive

Native dropdowns should be replaced later with a reusable `@wilayah/ui`
dropdown/listbox primitive. The immediate operator UI rework should not be
blocked by this, but new dropdown work should plan around a custom component so
we can support icons, styling, tooltips, button-like triggers, keyboard
navigation, and searchable combobox behavior later.

Long-term rule: app surfaces should not add new native `<select>` controls when
the interaction is user-facing and likely to need icons, filtering, or custom
styling. Internal tests or hidden browser-default controls remain acceptable
only with a clear reason.

### Mobile Mock Runs

Every major operator layout change needs mobile validation. Phone portrait,
foldable/tablet portrait, and foldable/tablet landscape can all fail in
different ways. Mock runs should capture these states before a UI PR is ready
for review.

## Requirements

- R1. The roadmap must include a future Program model with named sections and a
  clear distinction from live playlists.
- R2. Program UI must make the current Program, section, and selected item clear
  when a user is preparing or browsing saved Program content.
- R3. Operators must be able to add content to another Program section through
  an explicit target-selection flow rather than by silently changing the live
  playlist.
- R4. Phase 6 backend persistence must avoid blocking future Programs when it
  introduces playlist/cloud-save tables.
- R5. Phase 7 must own real workspace Programs, section sharing, and role-aware
  editing.
- R6. Display-template layer styles must be able to persist line spacing.
- R7. Operator display controls must eventually expose line spacing compactly
  without making the Display section busier by default.
- R8. Recitation builder planning must include max-lines-per-slide and paired
  original/translation workflows.
- R9. Direct manipulation and PPTX/image export stay deferred until the simpler
  live-presenter workflow is validated.
- R10. User-facing dropdowns should migrate to a custom UI primitive after the
  operator tools rework stabilizes.
- R11. Mobile and foldable mock runs must be part of review evidence for major
  operator layout changes.

## Implementation Units

### U1. Roadmap And Architecture Docs

- **Goal:** Update the master plan and architecture docs with Program,
  line-spacing, recitation-builder, and dropdown-primitive decisions.
- **Requirements:** R1, R2, R3, R4, R5, R6, R10
- **Dependencies:** none
- **Files:** `docs/master-plan.md`, `docs/architecture.md`,
  `docs/plans/README.md`
- **Approach:** Keep the additions high-level and phase-gated. Do not make
  backend or UI implementation promises beyond the phase boundaries.
- **Test scenarios:** Test expectation: none -- docs-only planning change.
- **Verification:** Docs explain what is planned now, what waits for Phase 6/7,
  and what is explicitly deferred.

### U2. Phase 4 Display Template Updates

- **Goal:** Capture line spacing in the display-template plan and data shape.
- **Requirements:** R6, R7
- **Dependencies:** U1
- **Files:** `docs/plans/phase-4-presentation-templates.md`
- **Approach:** Add `lineHeight` to text-layer styling guidance and make
  spacing part of Display controls without requiring a large slider.
- **Test scenarios:** Test expectation: none -- docs-only planning change.
- **Verification:** Phase 4 plan tells implementers to test line spacing across
  lower-third, full, alert, and auto-resize behavior.

### U3. Phase 5 Recitation Builder Updates

- **Goal:** Capture slide-maker learnings without turning Phase 5 into a
  PowerPoint clone.
- **Requirements:** R8, R9
- **Dependencies:** U1
- **Files:** `docs/plans/phase-5-deck-builder.md`
- **Approach:** Add paired/separate input mode, max-lines-per-slide, mismatch
  warnings, and direct-manipulation deferral to the plan.
- **Test scenarios:** Test expectation: none -- docs-only planning change.
- **Verification:** Phase 5 plan can be read by an implementation agent without
  assuming direct drag-resize editing is required.

### U4. Operator UX Follow-Up Notes

- **Goal:** Capture the custom dropdown primitive and mobile mock-run
  expectations in the UI audit plan.
- **Requirements:** R10, R11
- **Dependencies:** U1
- **Files:** `docs/plans/phase-4-7-operator-ux-audit.md`
- **Approach:** Treat dropdown replacement as a deferred UI-system follow-up,
  not part of the immediate operator tools rework.
- **Test scenarios:** Test expectation: none -- docs-only planning change.
- **Verification:** The audit plan names custom dropdowns and mobile mock runs
  as expected follow-up surfaces.

## Scope Boundaries

### In Scope

- docs-only roadmap and phase-plan amendments
- Program/Event planning
- line spacing model direction
- recitation builder prior-art takeaways
- dropdown primitive deferral
- mobile mock-run expectations

### Deferred To Follow-Up Work

- building Program or ProgramSection UI
- building the Program switcher, breadcrumb, or `Add to Program` target picker
- creating database tables or Supabase migrations
- replacing all native dropdowns
- adding direct manipulation slide editing
- adding PPTX/image export
- building a remote phone/follow transport, now routed to the Phase 7.5
  follow-room plan

## Validation

- markdown formatting
- stale-term search for contradictory guidance
- `pnpm verify` before the stacked docs PR is considered ready

## Risks

- Capturing too many future ideas can look like scope creep. The phase timing in
  this doc is meant to keep Phase 5 lean.
- Program sections and playlists are similar enough that they can be confused.
  The distinction must stay clear: Programs organize prepared service content;
  playlists drive live presentation order.
- Line spacing can worsen clipping if auto-resize does not account for it.
- Custom dropdown replacement can turn into design-system churn if it starts
  before the operator surface settles.

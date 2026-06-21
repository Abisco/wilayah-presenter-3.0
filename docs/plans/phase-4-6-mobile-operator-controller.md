# Phase 4.6: Mobile Operator Controller

Status: planned

Parent phase: after Phase 4 presentation templates and Phase 4.5 operator chrome
polish. Do not begin Phase 5 deck-builder UI until this mobile pass is reviewed,
unless the user explicitly accepts mobile debt.

## Goal

Make Wilayah Presenter usable as a mobile operator controller. The mobile app
should not feel like the desktop UI squeezed into a phone. It should prioritize
live confidence: what is on screen, what comes next, and how to present or
advance quickly.

The Fold screenshots from June 21, 2026 showed the current failure mode:
Search/Session panels can visually cover the preview, the preview is too large
for the first viewport, header controls take too much space, and foldable
landscape does not yet feel like a compact desktop booth view.

## Non-Goals

- Do not replace OBS, PowerPoint, or the full desktop operator workflow.
- Do not build full remote pairing or account-backed remote output in this
  phase.
- Do not add deck-builder complexity while mobile control is still brittle.
- Do not optimize for every Android browser UI variant before the main phone and
  foldable breakpoints work.

## Product Decisions

- Phone portrait is a controller view.
- Foldable/tablet portrait is a larger controller view, not a desktop clone.
- Foldable/tablet landscape may switch to a compact desktop-like layout.
- Preview should remain a stable reference and should not be covered by open
  panels.
- Secondary controls should not dominate the first viewport. `Present`,
  next/previous, and mode awareness matter most.
- A future phone-to-output remote control is possible, but it requires a later
  pairing/sync phase. This phase should remove UI barriers so that future work
  does not need a mobile rewrite.

## Required UX Shape

### First Viewport

- app identity and active content title
- compact primary controls
- live preview, smaller than current phone preview
- next/previous and Present reachable without hunting
- no Search or Session panel overlaying the preview

### Panels

- Search, Session, Create, Display, and Playlist controls should live in one
  mobile control area below or beside the preview.
- Opening a panel must not float over the preview.
- Collapsed panels should use compact rows or tabs, not large cards that hide
  important content.
- Expanded panels should scroll internally or within a predictable lower control
  region.

### Header

- Audit all top controls.
- `Present` remains the most visible action.
- Browse/Playlist mode should be visible but compact.
- Feedback, theme, and help should be secondary icon controls after Phase 4.5.
- Create should not be duplicated if it exists in the Session control area.

### Breakpoints

- phone portrait: controller-first stacked layout
- foldable/tablet portrait: preview plus control area with reduced chrome
- foldable/tablet landscape: compact desktop-like two-column layout is allowed
- desktop: preserve the main booth view

## Remote Controller Path

Future remote control likely needs:

- authenticated or paired device session
- websocket/realtime channel or a local-network/Tauri bridge
- explicit "this phone controls this output" state
- robust reconnect and stale-session behavior
- safety controls so accidental phone taps do not surprise the room

This phase should not build that transport. It should make the phone UI
reasonable enough that the future transport can reuse the controller surface.

## PR Atoms

### PR 1: Mobile Controller Plan And Test Harness

Goal: define device classes and add or update the mobile mock-run script.

Scope:

- plan document
- testing guide updates
- mock-run viewport matrix
- screenshot output paths outside the repo

Validation:

- mock run captures phone portrait, foldable/tablet portrait, and
  foldable/tablet landscape screenshots
- screenshots are not committed

### PR 2: Header And Primary Actions

Goal: reduce first-viewport chrome.

Scope:

- compress mobile header controls
- preserve `Present`
- move secondary controls according to Phase 4.5 chrome rules
- ensure mode awareness remains visible

Validation:

- screenshots prove header no longer consumes excessive vertical space
- no horizontal overflow

### PR 3: Preview And Panel Layout

Goal: stop panels from covering the preview and resize preview appropriately on
mobile.

Scope:

- preview sizing rules for phone and foldable/tablet widths
- mobile panel region below preview
- collapsed/expanded panel interaction

Validation:

- phone portrait screenshot with Search open
- phone portrait screenshot with Session open
- foldable portrait screenshot with a panel open
- no screenshot shows panel overlap on preview

### PR 4: Foldable Landscape Desktop-Like View

Goal: make unfolded/landscape devices feel close to desktop booth operation.

Scope:

- breakpoint adjustment
- two-column or compact desktop-like layout for landscape foldables/tablets
- no regression to desktop xl layout

Validation:

- foldable/tablet landscape screenshot
- desktop screenshot comparison

### PR 5: Mobile Mock Run Closeout

Goal: make mobile regressions hard to miss.

Scope:

- repeatable `pnpm mock-run:mobile` or equivalent phase command
- report JSON with viewport names and screenshot paths
- docs with how to run and interpret failures

Validation:

- mobile mock run passes
- Phase 1, Phase 3, and Phase 4 mock runs still pass where available

## Success Criteria

- phone portrait can search, present, advance, change layout, and create a quick
  announcement without losing the preview
- foldable/tablet portrait keeps the preview readable while controls remain
  reachable
- foldable/tablet landscape can use a desktop-like controller view
- no mobile screenshot shows Search, Session, Display, or Create covering the
  preview
- secondary controls no longer crowd the first viewport
- mobile mock run becomes part of the required validation before Phase 5

## Risks

- Browser chrome on mobile devices changes effective viewport height.
- CSS breakpoints based only on width may fail on foldables.
- A fixed preview can make the lower controls feel cramped if not sized
  carefully.
- Mobile remote control can create safety issues if accidental taps advance live
  output.

## Questions Before Implementation

1. Which device widths/heights should be canonical for the first mock run?
   Recommendation: iPhone/Android portrait, Fold portrait/opened portrait, and
   Fold/tablet landscape.
2. Should mobile default to Browse mode or show a task launcher first?
   Recommendation: keep Browse mode but make search immediately available.
3. Should Present be sticky on mobile?
   Recommendation: yes, but only if it does not cover the preview or text input.
4. Should output-window remote pairing be planned as Phase 6/7 backend work?
   Recommendation: yes; do not block mobile layout on transport.

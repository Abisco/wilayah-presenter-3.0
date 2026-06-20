# Phase 1 Current Parity Draft

Status: draft, not ready for implementation  
Owner scope: personal project  
Date: 2026-06-20

## Goal

Rebuild the core Wilayah Presenter workflow so the mosque can run a normal
program on v3 without losing the functionality that made v2 useful.

Phase 1 is about trust and buy-in. It should prove the new architecture can do
the old job cleanly before we add hadith, dua, ziyarat, marshiya/noha/matam
deck building, accounts, or AI.

## Non-Goals

- no public publishing
- no AI features
- no mosque workspaces
- no Supabase auth
- no Tauri desktop shell
- no PDF import
- no automated audio follow-along
- no replacement of OBS or PowerPoint

## Must Preserve From V2

- fast Quran lookup
- Arabic plus translation display
- playlist mode
- hotkey navigation
- lower third
- lower-third-left
- full output
- presenter-left output
- second-screen / presenter-view style control
- local persistence for booth usage
- settings/templates where useful

V3 does not need to migrate old localStorage settings. Starting fresh is
acceptable.

## Phase 1 Product Decisions Needed

Before implementation starts, decide:

- Quran source for Arabic text.
- Ali Quli Qara'i source/import path, keeping translator metadata for operator
  clarity and future translation comparison.
- Whether Phase 1 stores Quran data bundled, cached from API, or both.
- Whether web multi-window is sufficient before Tauri.
- Exact lower-third visual default.
- Whether the primary UI opens as search-first, queue-first, or a guided
  presentation workspace.
- Which controls belong in the first view versus menus, drawers, command
  palettes, or advanced settings.
- Whether layout selection should use visual thumbnails instead of text chips.
- Minimum hotkey set for parity.
- Local persistence format and reset behavior.
- Whether Cloudflare Pages beta should be configured during this phase.
- Browser screenshot/VRT tool for repeatable visual checks.

## Proposed Work Atoms

### Atom 1: Phase 1 Data Source Decision

Goal: choose the Quran data source and document import/source metadata.

Likely files:

- `docs/provider-setup.md`
- `docs/source-import-policy.md`
- `docs/plans/phase-1-current-parity.md`

Tests:

- no code tests unless a source adapter spike is included

Validation:

- user approves the source decision
- source metadata expectations are documented

### Atom 2: App Routes And State Skeleton

Goal: create the real app route structure and state boundaries for the guided
presentation workspace, output, and presenter views.

Likely files:

- `apps/web/src`
- `packages/presenter`
- `packages/data`

Tests:

- route-level smoke tests
- presenter contract unit tests

Validation:

- browser loads operator, output, and presenter routes
- no direct provider calls from UI

### Atom 3: Quran Lookup And Render Frames

Goal: search/select Quran verses and convert them into render frames.

Tests:

- verse lookup happy path
- missing verse behavior
- Arabic/translation segment mapping
- Ali Quli Qara'i metadata appears in source citation model

Validation:

- a known verse can be searched, queued, and previewed
- live output never shows loading

### Atom 4: Playlist Engine

Goal: implement a mixed-content-ready playlist while shipping Quran parity
first.

Tests:

- add/remove/reorder entries
- next/previous navigation
- playlist persistence
- mixed entry type model does not require refactor later

Validation:

- playlist mode can run through a prepared set of Quran verses

### Atom 5: Output Layouts

Goal: implement parity output looks as reusable renderer layouts.

Required layouts:

- lower third
- lower-third-left
- full
- presenter-left
- transparent-key if feasible in web Phase 1

Tests:

- render contract per layout
- long text behavior
- auto-resize on/off behavior

Validation:

- browser screenshots for each layout
- lower third readable over video-like background
- no text overlap

### Atom 6: Hotkeys And Operator Controls

Goal: restore the speed of live operation.

Minimum hotkeys to confirm:

- next
- previous
- Arabic size up/down
- translation size up/down
- toggle Arabic
- toggle translation
- playlist navigation

Tests:

- hotkey unit/integration coverage where practical
- browser validation for next/previous

Validation:

- operator can run a short playlist without mouse clicks

### Atom 7: Local Persistence

Goal: keep booth settings and prepared queues across reloads.

Tests:

- settings persist
- queue persists
- reset clears local state
- invalid stored state fails safely

Validation:

- reload keeps selected layout and playlist

### Atom 8: Design Review And Beta Readiness

Goal: verify the rebuilt parity UI is modern, approachable, and more useful
than v2 without losing speed for power users.

Validation:

- desktop screenshot
- narrow viewport screenshot
- lower-third over busy background
- compare against v2 clutter issues
- confirm the primary flow is search/click/present without information overload
- confirm advanced controls are tucked behind clean menus or visual controls
- document remaining visual gaps

## Success Criteria

- A real mosque program can run on v3 for Quran overlays.
- Lower third remains a first-class, polished output.
- Operator can search, queue, present, and navigate with hotkeys.
- Prepared content does not show loading on live output.
- `pnpm verify` passes.
- Browser validation includes screenshots or an approved screenshot substitute.
- The user reviews the Phase 1 parity demo before production cutover.

## Open Questions For User

- Which exact Ali Quli Qara'i data source do you want to approve for the
  non-commercial beta import?
- Should Phase 1 ship with only English translation, while preserving multi
  translation/language data structure?
- What are the must-have hotkeys from current mosque usage?
- Should transparent-key output be required in Phase 1 or can it follow?
- Should beta deployment happen before or after Phase 1 parity is usable?
- Which v2 visual/layout problems annoy operators most besides clutter?
- Should the primary Phase 1 design feel closer to a modern PowerPoint-style
  presentation flow or a search-first library tool?

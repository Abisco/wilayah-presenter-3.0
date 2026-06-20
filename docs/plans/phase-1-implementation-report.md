# Phase 1 Implementation Report

Status: ready for user review  
Owner scope: personal project  
Date: 2026-06-20  
Stack base: `codex/design-system-foundation`

Post-testing update: this report is historical for the first Phase 1 stack.
User testing found critical interaction gaps. Phase 1 is not complete until the
plan updates in `phase-1-current-parity.md` are implemented and re-reviewed.

## Outcome

The first Phase 1 stack rebuilt a queue-first subset of the v2 workflow in the
v3 architecture: search Quran content, add it to a local queue, present it in
multiple output layouts, use a presenter-style second window, persist the
session locally, and control live navigation with hotkeys.

This does not cut over `wilayahpresenter.com`. It is the reviewable v3 parity
stack to approve, revise, and then merge in order.

## PR Stack

- PR #3 `codex/phase-1-plan`: Phase 1 plan document.
- PR #4 `codex/phase-1-quran-data`: typed Quran data/content adapter.
- PR #5 `codex/phase-1-presenter-state`: local presenter state and
  persistence.
- PR #6 `codex/phase-1-output-layouts`: reusable output frame layouts.
- PR #7 `codex/phase-1-operator-workspace`: operator, output, and presenter
  routes in the first attempt. The revised plan removes the separate presenter
  route from Phase 1.
- PR #8 `codex/phase-1-hotkeys`: live hotkey parity.

## Parity Covered

- Quran lookup by reference and text from a replaceable data adapter.
- Ali Quli Qara'i translation support in a multi-translation-ready data shape.
- Local queue/playlists for the current session.
- Local persistence for queue, active item, and display settings.
- Web output window at `/output`.
- Web presenter view at `/presenter` in the first attempt. Revised Phase 1
  removes this route until a separate stage-view workflow is proven necessary.
- Layouts for full, presenter-left, lower-third, lower-third-left,
  transparent-key, and alert-banner.
- Operator-controlled bounded auto-resize setting.
- Hotkeys for next/previous, Arabic size, translation size, Arabic visibility,
  translation visibility, and output window launch.

## Source Policy Update

The project is non-commercial. Ali Quli Qara'i support is not blocked on a
formal attribution UI for Phase 1. We still keep translator/source metadata in
the model because operators need to know which translation is live, future
mosques may want translation comparison, and import quality depends on source
provenance.

## Design Review Evidence

Screenshots were captured during the Phase 1 operator workspace PR and kept out
of the repository:

- operator desktop
- operator narrow viewport
- lower-third output
- presenter view from the first attempt

Design observations from that pass:

- The new UI is calmer and more modern than v2, with search, queue, preview,
  and settings separated into clearer panels.
- Lower-third output is preserved because it is a high-use mosque workflow.
- The layout selector is still visually tall; a later design slice should
  consider a compact drawer, menu, or thumbnail picker.
- Narrow/mobile layout avoids horizontal overflow, but the output preview starts
  below the fold. That is acceptable for Phase 1, but should be revisited if
  phones become a primary operator device.

## Validation Completed

- `pnpm exec prettier --write docs/plans/phase-1-current-parity.md`
- `pnpm --filter @wilayah/data test`
- `pnpm --filter @wilayah/web typecheck`
- `pnpm test -- apps/web/src/areas/presenter/services/presenter-state.test.ts`
- `pnpm test -- apps/web/src/areas/presenter/services/presenter-persistence.test.ts`
- `pnpm test -- apps/web/src/areas/presenter/components/output-frame.test.tsx`
- `pnpm test -- apps/web/src/areas/presenter/services/presenter-hotkeys.test.ts`
- `pnpm verify`
- Fresh dev-server browser smoke at `http://127.0.0.1:5173/`: loaded the
  operator app, queued two Quran items through the UI, pressed `ArrowRight`,
  confirmed the preview advanced, and checked for browser console errors.

## Success Criteria Before Merge

- User reviews the stack in order and approves the Phase 1 direction.
- User confirms the operator UI is simple enough for non-technical mosque
  volunteers.
- User confirms lower-third behavior and live-output readability are acceptable.
- Mandatory PR review findings are fixed before merge.
- PRs are merged in stack order, not flattened.

## Known Follow-Ups

- Replace fixture Quran data with the approved full import path.
- Restore v2-style Quran Browse Mode as the default mode, separate from
  explicit Playlist Mode.
- Add Quran browse next/previous navigation across surah boundaries.
- Add virtual Bismillah before every new surah except Surah 1 and Surah 9.
- Default fresh app state and direct `/output` route to `Al-Fatihah 1:1`.
- Make `Enter` present the focused search result and `Shift+Enter` add it to
  the playlist.
- Replace the large persistent search result panel with a focused
  command/dropdown result surface.
- Move playlist into a drawer or compact panel with active item, hover, and
  pointer states.
- Ensure the operator page has no page-level scrolling at the booth viewport.
- Make `/output` flush to the viewport edges and keep lower-third against the
  bottom/edges.
- Remove Phase 1/Quran only/Local queue status badges from the primary UI.
- Remove the separate `/presenter` route from Phase 1; the operator page should
  be the presenter/control surface.
- Implement instant live sync for the output window. Preview-only staging can
  come later as an explicit operator mode.
- Add a drawer/advanced panel for visible Arabic and translation font controls.
- Add an operator-facing overflow/line-risk warning in addition to bounded
  auto-shrink.
- Decide whether the first beta deploy stays web-only or includes early Tauri
  packaging work.
- Add repeatable screenshot/VRT automation once the UI stabilizes.
- Before replacing localStorage-event sync with BroadcastChannel, add the
  service/hook tests documented in the Phase 1 plan and testing guide.
- Add custom text/announcement templates after Phase 1 parity is accepted.
- Add Shia duas and ziyarats through reviewed import adapters.
- Keep AI, accounts, organizations, publishing, and moderation out of Phase 1.

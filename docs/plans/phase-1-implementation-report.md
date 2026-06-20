# Phase 1 Implementation Report

Status: ready for user review  
Owner scope: personal project  
Date: 2026-06-20  
Stack base: `codex/design-system-foundation`

## Outcome

Phase 1 now has a stacked draft PR set that rebuilds the core v2 workflow in
the v3 architecture: search Quran content, add it to a local queue, present it
in multiple output layouts, use a presenter-style second window, persist the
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
  routes.
- PR #8 `codex/phase-1-hotkeys`: live hotkey parity.

## Parity Covered

- Quran lookup by reference and text from a replaceable data adapter.
- Ali Quli Qara'i translation support in a multi-translation-ready data shape.
- Local queue/playlists for the current session.
- Local persistence for queue, active item, and display settings.
- Web output window at `/output`.
- Web presenter view at `/presenter`.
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
- presenter view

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
- Implement instant live sync for output/presenter windows. Preview-only
  staging can come later as an explicit operator mode.
- Add `Present now` beside `Add to queue` in search results.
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

# Phase 4.7: Operator UI/UX Audit

Status: planned
Owner scope: personal open-source project
Last updated: 2026-06-21

Parent phase: after Phase 4.6 mobile/foldable operator controller. Do not begin
large Phase 5 deck-builder UI work until this pass is reviewed, unless the user
explicitly accepts the operator UX debt.

## Goal

Make the whole operator experience feel manageable, modern, and calm for a
non-technical mosque volunteer while preserving the speed that power operators
need during a live majlis.

This is not a visual-only polish pass. It is a workflow audit across layout,
information density, control hierarchy, sizing, responsive behavior, preview
trust, and first-run clarity.

## Questions To Answer

- Can a new operator open the app and present the default item without reading a
  manual?
- Is the primary path obvious: search or browse, present, advance, adjust output?
- Do Browse, Playlist, Display, Recitations, Announcements, Feedback, Help, and
  theme controls have the right prominence?
- Are we showing too much metadata, helper text, labels, or duplicated controls?
- Are buttons and titles sized for a control surface rather than a marketing
  page?
- Does the preview remain the anchor on desktop, phone portrait, foldable/tablet
  portrait, and foldable/tablet landscape?
- Are popovers, dialogs, and inline panels dismissible by clicking outside?
- Can an operator always predict what Next and Previous will do?
- Are display settings grouped by operator intent rather than implementation
  concept?
- Does the app still feel pleasant with Quran, dua/ziyarat, hadith, custom
  alert, and created note content?

## Scope

Must include:

- desktop operator layout density and visual hierarchy
- mobile and foldable operator layout review after Phase 4.6 changes
- header/chrome control hierarchy
- search panel, filter menu, and result row density
- session panel and previous/live/next cards
- Display controls, including visual style, layer colors, opacity, layout, and
  text-fit controls
- Recitations and Announcements section density, including ownership/editing
  indicators for user-owned vs built-in saved items
- saved quick-start actions, including delete, update, save-as-new,
  add-to-playlist, and present hierarchy
- Help, Feedback, theme toggle, and other secondary controls
- modal/popover light-dismiss behavior
- output preview accuracy and perceived scale on mobile
- tooltip coverage for unclear icon-only controls

Out of scope:

- backend auth, cloud sync, and publishing flows
- full deck-builder UX
- replacing OBS or PowerPoint
- a platform-admin template editor
- a full design system rewrite

## Color Picker Direction

The Phase 4 custom picker can stay as an in-app stopgap, but swatches alone are
not enough for long-term template editing. Wilayah Presenter 2 had a useful
hue/saturation picker pattern even though its surrounding UI was busy.

Recommended next step when improving the picker:

- evaluate `react-colorful` first because it is small, dependency-free,
  mobile-friendly, accessible, and gives the continuous hue/saturation control
  we want without native OS picker chrome
- keep swatches for fast mosque-friendly presets
- keep exact hex entry for repeatable brand/template colors
- avoid native `input[type=color]` for operator-facing controls because it opens
  inconsistent browser/OS UI
- promote the picker into `@wilayah/ui/components` only after a second use case
  appears outside the presenter display panel

## PR Atoms

1. Audit report only.
   - Capture screenshots across desktop, narrow desktop, phone portrait,
     foldable/tablet portrait, and foldable/tablet landscape.
   - List the top usability issues by severity.
   - Decide which issues block Phase 5.
2. Density and hierarchy cleanup.
   - Reduce overlarge non-output headings/buttons where appropriate.
   - Remove or hide duplicated controls.
   - Clarify primary vs secondary actions.
   - Rework quick-start actions so `Present` remains visible but
     add/update/save-as-new/delete do not all compete as full-size buttons in
     the first viewport.
3. Display settings simplification.
   - Group advanced choices behind progressive disclosure.
   - Rework color/style controls if they feel too busy.
4. Tooltip and help pass.
   - Add missing tooltips for icon-only or non-obvious controls.
   - Keep help contextual and short.
5. Regression mock run.
   - Add/update mock-run coverage so future agents catch the same UX failures.

## Success Criteria

- A volunteer can present, search, advance, and adjust the active output layout
  with no page-level confusion.
- Desktop operator view does not feel like an admin console or a crowded control
  booth.
- Mobile portrait is usable as a controller, not just technically responsive.
- Foldable/tablet landscape can use a desktop-like layout where space allows.
- Preview is never covered by expanded panels in validated mobile states.
- Core controls have clear hover/focus states and pointer affordances.
- Popovers/dialogs close on outside click unless there is a strong reason not
  to.
- Display settings expose common actions quickly and hide detailed tuning until
  needed.
- Saved quick starts can be deleted when user-owned, while built-in defaults are
  clearly marked as locked and can only be copied or used as a base.
- The Announcements section fits its core title, type, text, and primary action
  controls in the initial viewport at desktop booth sizes without visual
  crowding.
- Screenshots and mock-run evidence are included before the user reviews the
  pass.

## Validation

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- existing phase mock runs
- Phase 4.6 mobile mock run
- browser screenshots for:
  - desktop operator
  - desktop display settings
  - desktop Recitations and Announcements sections
  - phone portrait
  - foldable/tablet portrait
  - foldable/tablet landscape
  - output route lower third

## Risks

- Over-simplifying for new users can hide controls live operators need quickly.
- Keeping every control visible can recreate the old clutter problem.
- Mobile browser chrome can make a seemingly good responsive layout unusable.
- Tooltip/help copy can become a second manual if not kept short.
- Design churn can delay Phase 5 unless the audit produces reviewable PR atoms.

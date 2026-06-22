# Phase 4.7 Operator UX Audit Report

Date: 2026-06-21
Branch base: stacked after Phase 4.6 mobile operator harness

## Evidence

Latest local screenshots, not checked into the repo:

- `/tmp/wilayah-presenter-mobile-mock-run/phone-portrait-collapsed.png`
- `/tmp/wilayah-presenter-mobile-mock-run/phone-portrait-search-open.png`
- `/tmp/wilayah-presenter-mobile-mock-run/phone-portrait-session-open.png`
- `/tmp/wilayah-presenter-mobile-mock-run/phone-portrait-display-open.png`
- `/tmp/wilayah-presenter-mobile-mock-run/foldable-portrait-search-open.png`
- `/tmp/wilayah-presenter-mobile-mock-run/foldable-landscape.png`
- `/tmp/wilayah-presenter-mobile-mock-run/desktop-reference.png`

Validation command:

```bash
pnpm mock-run:mobile
pnpm verify
```

## Summary

The Phase 4.6 mobile pass fixed the worst layout failure: mobile panels no
longer cover the preview, and foldable landscape now behaves like a compact
desktop controller. Phase 4.7 should focus on reducing operator decision load.
The app is functional, but some areas still present too many equal-weight
controls at once.

## Findings

### High: Create Quick-Start Actions Are Too Busy

The Create panel currently shows `Add`, `Update saved`, `Save as new`, and
`Present` as peer buttons beside the text label. This makes the primary live
action compete with template-management actions.

Required follow-up:

- Keep `Present` visible as the primary action.
- Keep `Add to playlist` reachable but visually secondary.
- Move saved-template management into a compact action menu or lower-priority
  row.
- Add deletion for user-owned saved quick starts.
- Do not allow built-in quick starts to be deleted or edited in place; clearly
  mark them as locked and allow saving a copy.

### High: Display Settings Still Mix Common And Advanced Tasks

Display settings now support templates, layer colors, opacity, layouts, and text
fit. The controls work, but they are too dense when opened during a live
session.

Required follow-up:

- Keep the active visual style summary visible.
- Keep common toggles and color overrides reachable.
- Move advanced layout/text-fit tuning behind disclosure.
- Consider a better web color picker later, likely `react-colorful`, while
  keeping swatches and hex entry.

### Medium: Header Chrome Is Better But Still Needs A Hierarchy Pass

The header is improved after Phase 4.6, but feedback, theme, help, mode, and
present still occupy meaningful first-viewport space on small screens.

Required follow-up:

- Keep Browse/Playlist mode and `Present` prominent.
- Keep feedback, theme, and help as compact secondary icon controls.
- Add or verify tooltips for icon-only controls.

### Medium: Operator Typography And Button Scale Still Feel Heavy

Several non-output headings and buttons still read larger than a booth control
surface needs, especially in Create and Display.

Required follow-up:

- Reduce non-output title scale where it competes with the preview.
- Prefer compact icon-plus-label buttons for secondary actions.
- Avoid shrinking output preview text itself; only the operator chrome should be
  compressed.

### Medium: Mobile Is Usable But Needs A Dedicated Follow-Up Pass

The mock run now proves panels do not cover preview. The remaining question is
whether the phone view feels efficient enough for real remote-control use.

Required follow-up:

- Test a full phone mock run with search, present, next, create alert, and
  display adjustment.
- Decide whether `Present` should become sticky in a later remote-controller
  phase.
- Revisit foldable portrait once a real device screenshot is available after
  Phase 4.6 lands.

## Recommended 4.7 PR Order

1. Create quick-start action hierarchy and delete support.
2. Display settings simplification and color-control polish.
3. Header/tooltips/light-dismiss pass.
4. Typography and button density pass.
5. Updated UX mock run that includes Create and Display live workflows.

## Blockers Before Phase 5

- Create quick-start actions must be quieter and support deleting user-owned
  saved quick starts.
- Display settings must not feel like a wall of controls during a live session.
- A mock run must cover the operator workflows most likely to regress.
